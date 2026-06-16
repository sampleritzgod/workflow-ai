import "dotenv/config";
import { Pool } from "pg";
import { createCorsair } from "corsair";
import { gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";
import { extractCalendarEventFromEmail } from "../lib/ai/extract-event.js";

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const corsair = createCorsair({
  plugins: [gmail({ authType: "oauth_2" }), googlecalendar({ authType: "oauth_2" })],
  database: db,
  kek: process.env.CORSAIR_KEK,
  multiTenancy: true,
});

function stripHtml(html) {
  return String(html)
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

try {
  const userRow = await db.query('SELECT "corsairTenantId" FROM "User" ORDER BY "createdAt" ASC LIMIT 1');
  const tenantId = userRow.rows[0]?.corsairTenantId;
  if (!tenantId) throw new Error("No user tenant found in DB");

  // Grab recent inbox threads and find one that looks event-like
  const list = await corsair.withTenant(tenantId).gmail.api.threads.list({
    maxResults: 25,
    q: "in:inbox",
  });

  const threads = list.threads ?? [];
  if (!threads.length) throw new Error("No threads found");

  let picked = threads[0];
  for (const t of threads) {
    const snippet = (t.snippet ?? "").toLowerCase();
    if (/(meet|meeting|interview|appointment|schedule|calendar|invite|deadline|reminder|call)/.test(snippet)) {
      picked = t;
      break;
    }
  }

  const thread = await corsair.withTenant(tenantId).gmail.api.threads.get({
    id: picked.id,
    format: "full",
  });

  const msg = (thread.messages ?? [])[thread.messages?.length - 1];
  const headers = msg?.payload?.headers ?? [];
  const getH = (name) => headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";

  const body =
    msg?.payload?.body?.data
      ? Buffer.from(String(msg.payload.body.data).replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
      : msg?.snippet ?? thread.snippet ?? "";

  const email = {
    subject: getH("Subject") || "(no subject)",
    from: getH("From"),
    to: getH("To"),
    date: getH("Date"),
    body: stripHtml(body),
  };

  console.log("Picked thread:", picked.id, email.subject);

  const extracted = await extractCalendarEventFromEmail(email);
  console.log("Extracted:", extracted);

  if (!extracted.detected || !extracted.event) {
    console.log("No event detected; stopping.");
  } else {
    // Create the event
    const created = await corsair.withTenant(tenantId).googlecalendar.api.events.create({
      calendarId: "primary",
      event: {
        summary: extracted.event.title,
        description: extracted.event.description,
        location: extracted.event.location,
        start: { dateTime: extracted.event.start },
        end: { dateTime: extracted.event.end },
        attendees: extracted.event.attendees?.map((email) => ({ email })),
      },
    });
    console.log("Created calendar event:", { id: created.id, summary: created.summary, htmlLink: created.htmlLink });
  }
} catch (e) {
  console.error("VERIFY_EXTRACTION_ERROR", e instanceof Error ? e.message : e);
  console.error(e);
  process.exitCode = 1;
} finally {
  await db.end();
}

