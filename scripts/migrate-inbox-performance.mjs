import "dotenv/config";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(
  join(__dirname, "../prisma/sql/inbox-performance-migration.sql"),
  "utf-8",
);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  await pool.query(sql);
  console.log("Inbox metadata cache and indexes migrated successfully.");
} catch (err) {
  console.error(
    "Inbox performance migration failed:",
    err instanceof Error ? err.message : err,
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
