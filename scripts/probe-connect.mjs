import "dotenv/config";
import { Pool } from "pg";
import { createCorsair } from "corsair";
import { gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";
import { generateOAuthUrl } from "corsair/oauth";

const db = new Pool({ connectionString: process.env.DATABASE_URL });

console.log("PROBE STEP 3: getCorsair (createCorsair)");
const corsair = createCorsair({
  plugins: [gmail({ authType: "oauth_2" }), googlecalendar({ authType: "oauth_2" })],
  database: db,
  kek: process.env.CORSAIR_KEK,
  multiTenancy: true,
});
console.log("createCorsair OK");

try {
  console.log("PROBE: inspect corsair_integrations rows");
  const rows = await db.query("SELECT name FROM corsair_integrations");
  console.log("INTEGRATION_ROWS", rows.rows);
} catch (e) {
  console.error("INTEGRATION_TABLE_ERROR", e instanceof Error ? e.message : e);
}

try {
  console.log("PROBE STEP 4: generateOAuthUrl gmail");
  const res = await generateOAuthUrl(corsair, "gmail", {
    tenantId: "probe-tenant",
    redirectUri: `${process.env.NEXTAUTH_URL}/api/oauth/callback`,
  });
  console.log("OAUTH_URL_OK", res.url.slice(0, 90));
} catch (e) {
  console.error("PROBE_ERROR_NAME", e instanceof Error ? e.name : typeof e);
  console.error("PROBE_ERROR_MESSAGE", e instanceof Error ? e.message : String(e));
  console.error(e);
} finally {
  await db.end();
}
