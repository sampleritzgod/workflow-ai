import "dotenv/config";
import { Pool } from "pg";
import { createCorsair, setupCorsair } from "corsair";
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
  console.log("setupCorsair: provisioning integration rows...");
  const log = await setupCorsair(corsair);
  console.log(log);

  console.log("Setting Gmail OAuth app credentials...");
  await corsair.keys.gmail.set_client_id(process.env.GOOGLE_CLIENT_ID);
  await corsair.keys.gmail.set_client_secret(process.env.GOOGLE_CLIENT_SECRET);

  console.log("Setting Google Calendar OAuth app credentials...");
  await corsair.keys.googlecalendar.set_client_id(process.env.GOOGLE_CLIENT_ID);
  await corsair.keys.googlecalendar.set_client_secret(process.env.GOOGLE_CLIENT_SECRET);

  const rows = await db.query("SELECT name FROM corsair_integrations");
  console.log("INTEGRATION_ROWS", rows.rows);
  console.log("Done.");
} catch (e) {
  console.error("SETUP_ERROR", e instanceof Error ? e.message : e);
  console.error(e);
  process.exitCode = 1;
} finally {
  await db.end();
}
