import "dotenv/config";
import { Pool } from "pg";
import { createCorsair } from "corsair";
import { gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";
import { extractCalendarEventFromEmail } from "../lib/ai/extract-event";

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const corsair = createCorsair({
  plugins: [gmail({ authType: "oauth_2" }), googlecalendar({ authType: "oauth_2" })],
  database: db,
  kek: process.env.CORSAIR_KEK!,
  multiTenancy: true,
});

function stripHtml(html: string) {
  return String(html)
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeBase64Url(data?: string) {
  if (!data) return "";
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

async function main() {
  const userRow = await db.query(
    'SELECT "corsairTenantId" FROM "User" ORDER BY "createdAt" ASC LIMIT 1',
  );
  const tenantId = userRow.rows[0]?.corsairTenantId as string | undefined;
  if (!tenantId) throw new Error("No user tenant found in DB");

  const list = await corsair.withTenant(tenantId).gmail.api.threads.list({
    maxResults: 25,
    q: "in:inbox (meeting OR interview OR appointment OR schedule OR calendar OR deadline OR reminder OR invite OR call)",
  });

  const threads: Array<{ id?: string; snippet?: string }> = list.threads ?? [];
  if (!threads.length) throw new Error("No threads found");

  const candidates = threads
    .filter((t) => t.id)
    .slice(0, 15);

  let picked: { id: string; snippet?: string } | null = null;
  let pickedExtract: Awaited<ReturnType<typeof extractCalendarEventFromEmail>> | null = null;

  for (const t of candidates) {
    const snippet = t.snippet ?? "";
    const quick = await extractCalendarEventFromEmail({
      subject: snippet.slice(0, 80) || "(unknown subject)",
      from: "",
      body: snippet,
    });
    if (quick.detected) {
      picked = { id: t.id!, snippet: t.snippet };
      pickedExtract = quick;
      break;
    }
  }

  if (!picked) {
    picked = { id: candidates[0]!.id!, snippet: candidates[0]!.snippet };
  }

  const thread = await corsair.withTenant(tenantId).gmail.api.threads.get({
    id: picked.id,
    format: "full",
  });

  const threadMessages = thread.messages ?? [];
  const msg = threadMessages[threadMessages.length - 1];
  const headers: Array<{ name?: string; value?: string }> = msg?.payload?.headers ?? [];
  const getH = (name: string) =>
    headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";

  const rawBody =
    msg?.payload?.body?.data ? decodeBase64Url(msg.payload.body.data) : msg?.snippet ?? thread.snippet ?? "";

  const email = {
    subject: getH("Subject") || "(no subject)",
    from: getH("From"),
    to: getH("To") || undefined,
    date: getH("Date") || undefined,
    body: stripHtml(rawBody),
  };

  console.log("Picked thread:", picked.id, email.subject);

  const extracted = pickedExtract ?? (await extractCalendarEventFromEmail(email));
  console.log("Extracted:", extracted);

  if (!extracted.detected || !extracted.event) {
    console.log("No event detected; stopping.");
    return;
  }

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

  console.log("Created calendar event:", {
    id: created.id,
    summary: created.summary,
    htmlLink: created.htmlLink,
  });
}

main()
  .catch((e) => {
    console.error("VERIFY_EXTRACTION_ERROR", e instanceof Error ? e.message : e);
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });

