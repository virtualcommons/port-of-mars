import "reflect-metadata";
import { resolve } from "path";
import { DataSource, EntityManager, ObjectLiteral } from "typeorm";
import { Builder, fixturesIterator, Loader, Parser, Resolver } from "typeorm-fixtures-cli";
import dataSource from "./datasource";
import { Tournament } from "./entity/Tournament";
import { TournamentRound } from "./entity/TournamentRound";

async function seedFixtures(manager: EntityManager): Promise<void> {
  const loader = new Loader();
  loader.load(resolve("fixtures"));
  const fixtures = new Resolver().resolve(loader.fixtureConfigs);
  const builder = new Builder(dataSource, new Parser(), false);
  const rowsByEntity = new Map<string, ObjectLiteral[]>();

  for (const fixture of fixturesIterator(fixtures)) {
    const row = await builder.build(fixture);
    if (!Number.isInteger(row.id)) {
      throw new Error(`Bootstrap fixture ${fixture.name} must have a fixed integer id`);
    }
    const rows = rowsByEntity.get(fixture.entity) ?? [];
    rows.push(row);
    rowsByEntity.set(fixture.entity, rows);
  }

  for (const [entity, rows] of rowsByEntity) {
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
