import { getTenantCorsair } from "@/lib/corsair/tenant";
import { prisma } from "@/lib/db/prisma";
import { transformThread } from "@/lib/email/transform";
import type { EmailMessage, EmailThread } from "@/types/email";
import { extractHeader, extractMessageBody, parseFromHeader } from "@/lib/email/transform";

export async function fetchPriorityThreads(userId: string): Promise<EmailThread[]> {
  const tenant = await getTenantCorsair(userId);

  const response = await tenant.gmail.api.threads.list({
    maxResults: 50,
    q: "in:inbox",
  });

  const threads = response.threads ?? [];
  const threadIds = threads.map((t: { id?: string }) => t.id).filter(Boolean) as string[];

  const meta = await prisma.threadMeta.findMany({
    where: { userId, gmailThreadId: { in: threadIds } },
  });

  const metaMap = new Map(meta.map((m) => [m.gmailThreadId, m]));

  const enriched = await Promise.all(
    threads.map(async (thread: { id?: string }) => {
      if (!thread.id) return null;
      try {
        const full = await tenant.gmail.api.threads.get({
          id: thread.id,
          format: "metadata",
          metadataHeaders: ["From", "Subject", "Date"],
        });
        const threadMeta = metaMap.get(thread.id);
        return transformThread(full, threadMeta ?? undefined);
      } catch {
        return transformThread(thread, metaMap.get(thread.id) ?? undefined);
      }
    }),
  );

  return enriched
    .filter((t): t is EmailThread => t !== null)
    .sort((a, b) => b.priorityScore - a.priorityScore);
}

export async function fetchThread(userId: string, threadId: string) {
  const tenant = await getTenantCorsair(userId);

  const [thread, meta] = await Promise.all([
    tenant.gmail.api.threads.get({ id: threadId, format: "full" }),
    prisma.threadMeta.findUnique({
      where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
    }),
  ]);

  const messages: EmailMessage[] = (thread.messages ?? []).map((msg: {
    id?: string;
    payload?: { headers?: Array<{ name?: string; value?: string }> };
    snippet?: string;
  }) => {
    const headers = msg.payload?.headers ?? [];
    const from = extractHeader(headers, "From");
    const to = extractHeader(headers, "To");
    const subject = extractHeader(headers, "Subject");
    const date = extractHeader(headers, "Date");
    const { name } = parseFromHeader(from);

    return {
      id: msg.id ?? "",
      threadId,
      from: name,
      to,
      subject,
      body: extractMessageBody(msg.payload as Parameters<typeof extractMessageBody>[0]),
      date,
    };
  });

  return {
    thread: transformThread(thread, meta ?? undefined),
    messages,
  };
}

export async function archiveThread(userId: string, threadId: string) {
  const tenant = await getTenantCorsair(userId);
  await tenant.gmail.api.threads.modify({
    id: threadId,
    removeLabelIds: ["INBOX"],
  });
}
