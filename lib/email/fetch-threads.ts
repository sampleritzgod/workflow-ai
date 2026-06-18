import { getTenantCorsair } from "@/lib/corsair/tenant";
import { prisma } from "@/lib/db/prisma";
import { scoreThreadPriority } from "@/lib/email/priority";
import {
  extractHeader,
  extractMessageBody,
  extractThreadHeader,
  parseFromHeader,
  prismaTierToApp,
  transformThread,
} from "@/lib/email/transform";
import type { ParsedEvent } from "@/types/calendar";
import type {
  EmailMessage,
  EmailThread,
  EventSuggestionSummary,
  InboxPage,
} from "@/types/email";

const INBOX_PAGE_SIZE = 25;
const GMAIL_SYNC_CONCURRENCY = 5;
const SYNC_FRESHNESS_MS = 60_000;

type GmailHeader = { name?: string; value?: string };
type GmailMessage = {
  id?: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: Date | string | number | null;
  payload?: {
    headers?: GmailHeader[];
    mimeType?: string;
    body?: { data?: string };
    parts?: Array<{
      mimeType?: string;
      body?: { data?: string };
      parts?: unknown[];
    }>;
  };
};
type GmailThread = {
  id?: string;
  snippet?: string;
  labelIds?: string[];
  messages?: GmailMessage[];
};

type CachedThreadRow = {
  id: string;
  gmailThreadId: string;
  subject: string;
  sender: string;
  senderEmail: string;
  snippet: string;
  receivedAt: Date;
  unread: boolean;
  labelIds: string[];
  priorityScore: number;
  priorityTier: Parameters<typeof prismaTierToApp>[0];
  aiSummary: string | null;
  suggestedAction: string | null;
};

type CursorPayload = {
  receivedAt: string;
  id: string;
};

const globalForInboxSync = globalThis as unknown as {
  inboxSyncs: Map<string, Promise<SyncResult>> | undefined;
};

const inboxSyncs = globalForInboxSync.inboxSyncs ?? new Map<string, Promise<SyncResult>>();

if (process.env.NODE_ENV !== "production") {
  globalForInboxSync.inboxSyncs = inboxSyncs;
}

function encodeCursor(row: { receivedAt: Date; id: string }): string {
  return Buffer.from(
    JSON.stringify({ receivedAt: row.receivedAt.toISOString(), id: row.id } satisfies CursorPayload),
  ).toString("base64url");
}

function decodeCursor(cursor: string | null): CursorPayload | null {
  if (!cursor) return null;

  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as CursorPayload;
    if (!parsed.id || Number.isNaN(new Date(parsed.receivedAt).getTime())) return null;
    return parsed;
  } catch {
    return null;
  }
}

function toEventSuggestionSummary(suggestion: {
  id: string;
  confidenceScore: number;
  confidenceTier: string;
  eventDraft: unknown;
  reason: string | null;
}): EventSuggestionSummary {
  const draft = suggestion.eventDraft as ParsedEvent;
  return {
    id: suggestion.id,
    confidenceScore: suggestion.confidenceScore,
    confidenceTier: suggestion.confidenceTier as EventSuggestionSummary["confidenceTier"],
    title: draft.title,
    start: draft.start,
    end: draft.end,
    location: draft.location,
    reason: suggestion.reason ?? undefined,
  };
}

function cachedRowToThread(
  row: CachedThreadRow,
  suggestion?: EventSuggestionSummary,
): EmailThread {
  return {
    id: row.gmailThreadId,
    subject: row.subject,
    snippet: row.snippet,
    from: row.sender,
    fromEmail: row.senderEmail,
    date: row.receivedAt.toISOString(),
    unread: row.unread,
    labelIds: row.labelIds,
    priorityScore: row.priorityScore,
    priorityTier: prismaTierToApp(row.priorityTier),
    aiSummary: row.aiSummary ?? undefined,
    suggestedAction: row.suggestedAction ?? undefined,
    eventSuggestion: suggestion,
  };
}

export async function fetchCachedInboxPage(
  userId: string,
  cursor: string | null,
  limit = INBOX_PAGE_SIZE,
): Promise<InboxPage> {
  const decodedCursor = decodeCursor(cursor);
  const cursorDate = decodedCursor ? new Date(decodedCursor.receivedAt) : null;

  let [rows, integration] = await Promise.all([
    prisma.threadMeta.findMany({
      where: {
        userId,
        syncedAt: { not: null },
        ...(decodedCursor && cursorDate
          ? {
              OR: [
                { receivedAt: { lt: cursorDate } },
                { receivedAt: cursorDate, id: { lt: decodedCursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    }),
    prisma.integrationAccount.findUnique({
      where: { userId_provider: { userId, provider: "gmail" } },
      select: {
        lastSyncedAt: true,
        lastSyncAttemptAt: true,
        syncCursor: true,
      },
    }),
  ]);

  const initialDbCount = await prisma.threadMeta.count({ where: { userId } });
  console.info(`[INBOX] Initial DB thread count for user ${userId}: ${initialDbCount}`);

  if (!cursor && rows.length === 0 && integration) {
    console.info(`[SYNC] DB is empty for user ${userId}. Fetching latest 25 Gmail threads directly...`);
    try {
      const syncResult = await syncLatestGmailMetadata(userId);
      console.info(`[SYNC] Direct synchronous fetch complete. Synced count: ${syncResult.synced}`);
      
      const [newRows, newIntegration] = await Promise.all([
        prisma.threadMeta.findMany({
          where: {
            userId,
            syncedAt: { not: null },
          },
          orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
          take: limit + 1,
        }),
        prisma.integrationAccount.findUnique({
          where: { userId_provider: { userId, provider: "gmail" } },
          select: {
            lastSyncedAt: true,
            lastSyncAttemptAt: true,
            syncCursor: true,
          },
        }),
      ]);
      rows = newRows;
      integration = newIntegration;
      console.info(`[SYNC] Re-fetched DB rows. New row count: ${rows.length}`);
    } catch (syncError) {
      console.error(`[SYNC] Direct synchronous sync failed:`, syncError);
    }
  }

  const pageRows = rows.slice(0, limit);
  const threadIds = pageRows.map((row) => row.gmailThreadId);
  const suggestions =
    threadIds.length === 0
      ? []
      : await prisma.eventSuggestion.findMany({
          where: {
            userId,
            gmailThreadId: { in: threadIds },
            status: "PENDING",
          },
        });
  const suggestionMap = new Map(
    suggestions.map((suggestion) => [
      suggestion.gmailThreadId,
      toEventSuggestionSummary(suggestion),
    ]),
  );
  const hasCachedNextPage = rows.length > limit;
  const hasMore = hasCachedNextPage || Boolean(integration?.syncCursor);
  const lastRow = pageRows[pageRows.length - 1];
  const cacheIsCold = !cursor && pageRows.length === 0;
  const freshnessReference = cacheIsCold
    ? integration?.lastSyncAttemptAt
    : integration?.lastSyncAttemptAt ?? integration?.lastSyncedAt;
  const syncIsDue =
    !cursor &&
    (!freshnessReference ||
      Date.now() - freshnessReference.getTime() > SYNC_FRESHNESS_MS);
  const syncIsRunning = inboxSyncs.has(`${userId}:latest`);

  console.info(`[INBOX] Final inbox thread count returning to client: ${pageRows.length}`);

  return {
    threads: pageRows.map((row) =>
      cachedRowToThread(
        row as CachedThreadRow,
        suggestionMap.get(row.gmailThreadId),
      ),
    ),
    nextCursor: hasMore && lastRow ? encodeCursor(lastRow) : null,
    hasMore,
    syncing: Boolean(integration) && (syncIsDue || syncIsRunning),
  };
}

function parseReceivedAt(message: GmailMessage | undefined): Date {
  const internalDate = message?.internalDate;

  if (internalDate instanceof Date && !Number.isNaN(internalDate.getTime())) {
    return internalDate;
  }

  if (typeof internalDate === "number" || typeof internalDate === "string") {
    const numericDate = Number(internalDate);
    const parsed = Number.isNaN(numericDate)
      ? new Date(internalDate)
      : new Date(numericDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const dateHeader = extractHeader(message?.payload?.headers, "Date");
  if (dateHeader !== undefined) {
    const parsed = new Date(dateHeader);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return new Date(0);
}

export function gmailThreadToMetadata(thread: GmailThread) {
  if (!thread.id) return null;

  const messages = thread.messages ?? [];
  const latest = messages[messages.length - 1];
  const fromHeader = extractThreadHeader(messages, "From") ?? "";
  const { name: sender, email: senderEmail } = parseFromHeader(fromHeader);
  const subject = extractThreadHeader(messages, "Subject") ?? "(no subject)";
  const labelIds = latest?.labelIds ?? thread.labelIds ?? [];
  const snippet = thread.snippet ?? latest?.snippet ?? "";
  const priority = scoreThreadPriority({ subject, snippet, from: sender });

  return {
    gmailThreadId: thread.id,
    subject,
    sender,
    senderEmail,
    snippet,
    receivedAt: parseReceivedAt(latest),
    unread: labelIds.includes("UNREAD"),
    labelIds,
    priorityScore: priority.score,
    priorityTier: priority.tier,
  };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

type SyncResult = {
  synced: number;
  nextPageToken: string | null;
  durationMs: number;
};

async function runGmailMetadataSync(
  userId: string,
  pageToken: string | undefined,
): Promise<SyncResult> {
  const startedAt = performance.now();
  const tenant = await getTenantCorsair(userId);
  const response = await tenant.gmail.api.threads.list({
    maxResults: INBOX_PAGE_SIZE,
    pageToken,
    q: "in:inbox",
  });
  const threadIds = (response.threads ?? [])
    .map((thread: { id?: string }) => thread.id)
    .filter((id: string | undefined): id is string => Boolean(id));

  console.info(`[SYNC] Gmail thread count fetched: ${threadIds.length}`);

  const metadata = await mapWithConcurrency(
    threadIds,
    GMAIL_SYNC_CONCURRENCY,
    async (threadId) => {
      try {
        // Omitting metadataHeaders avoids the connector's comma-joined query value,
        // which can make Gmail omit Subject/From headers.
        const thread = await tenant.gmail.api.threads.get({
          id: threadId,
          format: "metadata",
        });
        return gmailThreadToMetadata(thread as GmailThread);
      } catch (error) {
        console.warn("GMAIL_THREAD_METADATA_SYNC_FAILED", { threadId, error });
        return null;
      }
    },
  );
  const rows = metadata.filter((row): row is NonNullable<typeof row> => row !== null);
  const syncedAt = new Date();

  if (rows.length > 0) {
    let successCount = 0;
    await mapWithConcurrency(rows, 5, async (row) => {
      try {
        await prisma.threadMeta.upsert({
          where: {
            userId_gmailThreadId: {
              userId,
              gmailThreadId: row.gmailThreadId,
            },
          },
          create: {
            userId,
            ...row,
            syncedAt,
          },
          update: {
            subject: row.subject,
            sender: row.sender,
            senderEmail: row.senderEmail,
            snippet: row.snippet,
            receivedAt: row.receivedAt,
            unread: row.unread,
            labelIds: row.labelIds,
            priorityScore: row.priorityScore,
            priorityTier: row.priorityTier,
            syncedAt,
          },
        });
        successCount++;
      } catch (err) {
        console.error(`[SYNC] Failed to upsert thread ${row.gmailThreadId}:`, err);
      }
    });
    console.info(`[SYNC] Threads inserted/updated in DB: ${successCount}/${rows.length}`);
  }

  const nextPageToken = response.nextPageToken ?? null;
  const durationMs = Math.round((performance.now() - startedAt) * 10) / 10;
  console.info("GMAIL_METADATA_PAGE_SYNCED", {
    userId,
    synced: rows.length,
    durationMs,
    scope: pageToken ? "older" : "latest",
  });

  return { synced: rows.length, nextPageToken, durationMs };
}

function withSyncLock(key: string, task: () => Promise<SyncResult>) {
  const existing = inboxSyncs.get(key);
  if (existing) return existing;

  const promise = task().finally(() => {
    inboxSyncs.delete(key);
  });
  inboxSyncs.set(key, promise);
  return promise;
}

export function syncLatestGmailMetadata(userId: string): Promise<SyncResult> {
  return withSyncLock(`${userId}:latest`, async () => {
    await prisma.integrationAccount.update({
      where: { userId_provider: { userId, provider: "gmail" } },
      data: { lastSyncAttemptAt: new Date() },
    });

    const [result, integration] = await Promise.all([
      runGmailMetadataSync(userId, undefined),
      prisma.integrationAccount.findUnique({
        where: { userId_provider: { userId, provider: "gmail" } },
        select: { syncCursor: true, syncComplete: true },
      }),
    ]);

    await prisma.integrationAccount.update({
      where: { userId_provider: { userId, provider: "gmail" } },
      data: {
        lastSyncedAt: new Date(),
        lastSyncAttemptAt: new Date(),
        ...(!integration?.syncCursor && !integration?.syncComplete
          ? {
              syncCursor: result.nextPageToken,
              syncComplete: !result.nextPageToken,
            }
          : {}),
      },
    });

    return result;
  });
}

export function syncOlderGmailMetadata(userId: string): Promise<SyncResult> {
  return withSyncLock(`${userId}:older`, async () => {
    const integration = await prisma.integrationAccount.findUnique({
      where: { userId_provider: { userId, provider: "gmail" } },
      select: { syncCursor: true },
    });

    if (!integration?.syncCursor) {
      return { synced: 0, nextPageToken: null, durationMs: 0 };
    }

    await prisma.integrationAccount.update({
      where: { userId_provider: { userId, provider: "gmail" } },
      data: { lastSyncAttemptAt: new Date() },
    });
    const result = await runGmailMetadataSync(userId, integration.syncCursor);
    await prisma.integrationAccount.update({
      where: { userId_provider: { userId, provider: "gmail" } },
      data: {
        lastSyncedAt: new Date(),
        lastSyncAttemptAt: new Date(),
        syncCursor: result.nextPageToken,
        syncComplete: !result.nextPageToken,
      },
    });
    return result;
  });
}

export async function fetchThread(userId: string, threadId: string) {
  const tenant = await getTenantCorsair(userId);

  const [thread, meta, suggestion] = await Promise.all([
    tenant.gmail.api.threads.get({ id: threadId, format: "full" }),
    prisma.threadMeta.findUnique({
      where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
    }),
    prisma.eventSuggestion.findUnique({
      where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
    }),
  ]);

  const messages: EmailMessage[] = (thread.messages ?? []).map((msg: GmailMessage) => {
    const headers = msg.payload?.headers ?? [];
    const from = extractHeader(headers, "From") ?? "";
    const to = extractHeader(headers, "To") ?? "";
    const subject = extractHeader(headers, "Subject") ?? "(no subject)";
    const date =
      msg.internalDate instanceof Date
        ? msg.internalDate.toISOString()
        : extractHeader(headers, "Date") ?? "";
    const { name } = parseFromHeader(from);

    return {
      id: msg.id ?? "",
      threadId,
      from: name,
      to,
      subject,
      body: extractMessageBody(msg.payload),
      date,
    };
  });

  const transformed = transformThread(thread, meta ?? undefined);
  return {
    thread:
      suggestion?.status === "PENDING"
        ? {
            ...transformed,
            eventSuggestion: toEventSuggestionSummary(suggestion),
          }
        : transformed,
    messages,
  };
}

export async function archiveThread(userId: string, threadId: string) {
  const tenant = await getTenantCorsair(userId);
  await tenant.gmail.api.threads.modify({
    id: threadId,
    removeLabelIds: ["INBOX"],
  });
  await prisma.threadMeta.deleteMany({
    where: { userId, gmailThreadId: threadId },
  });
}
