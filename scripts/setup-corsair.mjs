#!/usr/bin/env node
/**
 * Runs Corsair table migration against DATABASE_URL.
 * Usage: node scripts/setup-corsair.mjs
 */
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import pg from "pg";
import "dotenv/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(join(__dirname, "../prisma/sql/corsair-migration.sql"), "utf-8");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  await pool.query(sql);
  console.log("Corsair tables migrated successfully.");
} catch (err) {
  console.error("Corsair migration failed:", err.message);
  process.exit(1);
} finally {
  await pool.end();
}
