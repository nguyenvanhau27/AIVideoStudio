import path from "node:path";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./client";

async function main() {
  const url = process.env.DATABASE_URL ?? "postgres://avs:avs@localhost:5432/avs";
  const { db, close } = createDb(url);
  await migrate(db, { migrationsFolder: path.resolve(__dirname, "../migrations") });
  await close();
  console.log("Đã chạy migration.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
