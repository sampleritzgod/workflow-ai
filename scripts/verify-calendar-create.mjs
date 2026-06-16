import "dotenv/config";
import { Pool } from "pg";
import { createCorsair } from "corsair";
import { gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";

function isoInMinutes(mins) {
  return new Date(Date.now() + mins * 60_000).toISOString();
}

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const corsair = createCorsair({
  plugins: [gmail({ authType: "oauth_2" }), googlecalendar({ authType: "oauth_2" })],
  database: db,
  kek: process.env.CORSAIR_KEK,
  multiTenancy: true,
});

try {
  const userRow = await db.query('SELECT "corsairTenantId" FROM "User" ORDER BY "createdAt" ASC LIMIT 1');
  const tenantId = userRow.rows[0]?.corsairTenantId;
  if (!tenantId) throw new Error("No user tenant found in DB");

  const start = isoInMinutes(10);
  const end = isoInMinutes(40);
  console.log("Creating event for tenant", tenantId, { start, end });

  const created = await corsair.withTenant(tenantId).googlecalendar.api.events.create({
    calendarId: "primary",
    event: {
      summary: "Test Event From FlowMail",
      start: { dateTime: start },
      end: { dateTime: end },
    },
  });

  console.log("Created:", { id: created.id, summary: created.summary, htmlLink: created.htmlLink });

  // Verify it shows up via API (read)
  const list = await corsair.withTenant(tenantId).googlecalendar.api.events.getMany({
    calendarId: "primary",
    timeMin: isoInMinutes(-5),
    timeMax: isoInMinutes(60),
    singleEvents: true,
    orderBy: "startTime",
    q: "Test Event From FlowMail",
  });

  const match = (list.items ?? []).find((e) => e.id === created.id) ?? (list.items ?? [])[0];
  console.log("Verified in getMany:", match ? { id: match.id, summary: match.summary } : null);
} catch (e) {
  console.error("VERIFY_CREATE_ERROR", e instanceof Error ? e.message : e);
  console.error(e);
  process.exitCode = 1;
} finally {
  await db.end();
}

