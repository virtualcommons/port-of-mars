import { resolve } from "node:path";
import dataSource from "./datasource";
import { loadFixtures } from "./fixtures";

async function main(): Promise<void> {
  await dataSource.initialize();
  try {
    await loadFixtures(dataSource.manager, resolve("fixtures"));
  } finally {
    await dataSource.destroy();
  }
}

main().catch(error => {
  console.error("Fixture loading failed", error);
  process.exitCode = 1;
});
