import "dotenv/config";
import { Pool } from "pg";
import { createCorsair } from "corsair";
import { gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";

const db = new Pool({ connectionString: process.env.DATABASE_URL });

const corsair = createCorsair({
  plugins: [gmail({ authType: "oauth_2" }), googlecalendar({ authType: "oauth_2" })],
  database: db,
  kek: process.env.CORSAIR_KEK,
  multiTenancy: true,
});

try {
  console.log("== Users (Prisma) ==");
  const users = await db.query('SELECT id, email, "corsairTenantId" FROM "User"');
  console.log(users.rows);

  console.log("\n== corsair_accounts (per-tenant tokens) ==");
  const accts = await db.query(
    `SELECT a.tenant_id, i.name AS integration
     FROM corsair_accounts a
     JOIN corsair_integrations i ON i.id = a.integration_id`,
  );
  console.log(accts.rows);

  console.log("\n== IntegrationAccount (app table) ==");
  const appAccts = await db.query('SELECT "userId", provider FROM "IntegrationAccount"');
  console.log(appAccts.rows);

  const tenantId = users.rows[0]?.corsairTenantId;
  if (!tenantId) {
    console.log("\nNo user / tenant found; cannot probe calendar call.");
  } else {
    console.log(`\n== events.getMany for tenant ${tenantId} ==`);
    const now = new Date();
    const from = new Date(now.getTime() - 86400000).toISOString();
    const to = new Date(now.getTime() + 7 * 86400000).toISOString();
    try {
      const res = await corsair.withTenant(tenantId).googlecalendar.api.events.getMany({
        calendarId: "primary",
        timeMin: from,
        timeMax: to,
        singleEvents: true,
        orderBy: "startTime",
      });
      console.log("CALENDAR_OK items:", (res.items ?? []).length);
    } catch (e) {
      console.error("CALENDAR_ERROR_NAME", e instanceof Error ? e.name : typeof e);
      console.error("CALENDAR_ERROR_MESSAGE", e instanceof Error ? e.message : String(e));
      console.error(e);
    }
  }
} catch (e) {
  console.error("PROBE_FATAL", e instanceof Error ? e.message : e);
  console.error(e);
} finally {
  await db.end();
}
