import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  try {
    console.log("Connecting to PG database...");
    
    console.log("\n--- Users ---");
    const usersRes = await pool.query('SELECT id, email, name, "corsairTenantId" FROM "User"');
    console.log(usersRes.rows);
    
    const user = usersRes.rows[0];
    if (!user) {
      console.log("No users found in database!");
      return;
    }

    console.log("\n--- Integration Accounts ---");
    const integrationsRes = await pool.query('SELECT * FROM "IntegrationAccount"');
    console.log(integrationsRes.rows);

    console.log("\n--- ThreadMeta Count ---");
    const countRes = await pool.query('SELECT COUNT(*) FROM "ThreadMeta"');
    console.log("Total ThreadMeta rows:", countRes.rows[0].count);

    console.log("\n--- Priority Tiers Count ---");
    const priorityRes = await pool.query('SELECT "priorityTier", COUNT(*) FROM "ThreadMeta" GROUP BY "priorityTier"');
    console.log(priorityRes.rows);

    console.log("\n--- Sample ThreadMeta ---");
    const sampleRes = await pool.query('SELECT id, "gmailThreadId", subject, sender, "priorityScore", "priorityTier", "syncedAt" FROM "ThreadMeta" ORDER BY "receivedAt" DESC LIMIT 5');
    console.log(sampleRes.rows);

  } catch (err) {
    console.error("Error running query:", err);
  } finally {
    await pool.end();
  }
}

main();
