import "reflect-metadata";
import { resolve } from "path";
import { DataSource, EntityManager } from "typeorm";
import dataSource from "./datasource";
import { Tournament } from "./entity/Tournament";
import { TournamentRound } from "./entity/TournamentRound";
import { readFixtureRows } from "./fixtures";

async function seedFixtures(manager: EntityManager): Promise<void> {
  for await (const { entity, rows } of readFixtureRows(resolve("fixtures"))) {
    if (rows.some(row => !Number.isInteger(row.id))) {
      throw new Error(`Bootstrap fixtures for ${entity} must have fixed integer IDs`);
    }
    // Include the generated primary key so inserts use the fixture IDs.
    const columns = manager.connection
      .getMetadata(entity)
      .columns.filter(column => column.isInsert)
      .map(column => column.propertyPath);
    await manager
      .createQueryBuilder()
      .insert()
      .into(entity, columns)
      .values(rows)
      .orIgnore()
      .execute();
  }
}

async function ensureFreeplayRound(manager: EntityManager): Promise<void> {
  const name = "freeplay";
  const tournament =
    (await manager.findOneBy(Tournament, { name })) ??
    (await manager.save(Tournament, { name, active: true }));

  const tournamentId = tournament.id;
  if (!(await manager.existsBy(TournamentRound, { tournamentId }))) {
    await manager.insert(TournamentRound, {
      tournamentId,
      roundNumber: 1,
      numberOfGameRounds: 10,
      introSurveyUrl: "",
      exitSurveyUrl: "",
    });
  }
}

async function bootstrap(): Promise<void> {
  const options = dataSource.options;
  if (options.type !== "postgres" || !options.database) {
    throw new Error("Database bootstrap requires a named PostgreSQL database");
  }

  const maintenance = new DataSource({
    ...options,
    database: "postgres",
    entities: [],
    migrations: [],
    installExtensions: false,
  });
  await maintenance.initialize();
  const connection = maintenance.createQueryRunner();

  try {
    // Serialize bootstraps in the maintenance database, even before the app database exists.
    await connection.query("SELECT pg_advisory_lock(27304, hashtext($1))", [options.database]);
    const [missing] = await connection.query(
      "SELECT format('CREATE DATABASE %I', $1::name) AS statement WHERE NOT EXISTS " +
        "(SELECT FROM pg_database WHERE datname = $1)",
      [options.database]
    );
    if (missing) {
      await connection.query(missing.statement);
    }

    await dataSource.initialize();
    try {
      const migrations = await dataSource.runMigrations();
      await dataSource.transaction(async manager => {
        await seedFixtures(manager);
        await ensureFreeplayRound(manager);
      });
      console.log(`Database ready (${migrations.length} migrations applied)`);
    } finally {
      await dataSource.destroy();
    }
  } finally {
    await connection.release();
    await maintenance.destroy();
  }
}

bootstrap().catch(error => {
  console.error("Database bootstrap failed", error);
  process.exitCode = 1;
});
