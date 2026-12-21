import { DataSourceOptions, DataSource } from "typeorm";
import * as fs from "fs";

const username = process.env.DB_USER || "marsmadness";
const adminUser = process.env.DB_ADMIN_USER || username;
const postgresConnectionOptions: DataSourceOptions = {
  type: "postgres",
  host: process.env.DB_HOST || "db",
  port: 5432,
  username,
  password: fs
    .readFileSync(process.env.DB_PASSWORD_FILE || "/run/secrets/pom_db_password", "utf8")
    .trim(),
  installExtensions: username === adminUser,
  synchronize: false,
  logging: false,
  entities: ["src/entity/**/*.{js,ts}"],
  migrations: ["src/migration/**/*.{js,ts}"],
};

const appDataSource = new DataSource({
  ...postgresConnectionOptions,
  database: process.env.DB_NAME || "port_of_mars",
});

const testDataSource = new DataSource({
  ...postgresConnectionOptions,
  database: process.env.TEST_DB_NAME || "pom_testing",
});

const dataSource = process.env.NODE_ENV === "test" ? testDataSource : appDataSource;
export default dataSource;
