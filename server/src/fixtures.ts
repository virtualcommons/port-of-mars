import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { EntityManager, ObjectLiteral } from "typeorm";
import { parse } from "yaml";

export async function* readFixtureRows(directory: string) {
  const files = await readdir(directory, { withFileTypes: true });
  for (const file of files) {
    if (!file.isFile() || !/\.ya?ml$/.test(file.name)) {
      continue;
    }
    const { entity, items } = parse(await readFile(join(directory, file.name), "utf8")) as {
      entity: string;
      items: Record<string, ObjectLiteral>;
    };
    yield { entity, rows: Object.values(items) };
  }
}

export async function loadFixtures(manager: EntityManager, directory: string): Promise<void> {
  for await (const { entity, rows } of readFixtureRows(directory)) {
    await manager.getRepository(entity).save(rows);
  }
}
