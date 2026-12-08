import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export function createDb(url: string) {
  const sql = postgres(url);
  return { db: drizzle(sql, { schema }), close: () => sql.end() };
}
