import type { EmailThread, PriorityTier } from "@/types/email";
import type { PriorityTier as PrismaPriorityTier } from "@/app/generated/prisma/client";
import { scoreToTier } from "@/lib/email/priority";

export function prismaTierToApp(tier: PrismaPriorityTier): PriorityTier {
  return tier as PriorityTier;
}

export function extractHeader(
  headers: Array<{ name?: string; value?: string }> | undefined,
  name: string,
): string | undefined {
  const header = headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return header ? (header.value ?? "") : undefined;
}

export function extractThreadHeader(
  messages: Array<{ payload?: { headers?: Array<{ name?: string; value?: string }> } }> | undefined,
  name: string,
): string | undefined {
  if (!messages) return undefined;

  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const value = extractHeader(messages[index].payload?.headers, name);
    if (value !== undefined) return value;
  }

  return undefined;
}

export function parseFromHeader(from: string): { name: string; email: string } {
  const match = from.match(/^(.+?)\s*<(.+?)>$/);
  if (match) {
    return { name: match[1].replace(/"/g, "").trim(), email: match[2] };
  }
  return { name: from, email: from };
}

export function decodeBody(data?: string): string {
  if (!data) return "";
  try {
    return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
  } catch {
    return data;
  }
}

export function extractMessageBody(
  payload: {
    mimeType?: string;
    body?: { data?: string };
    parts?: Array<{ mimeType?: string; body?: { data?: string }; parts?: unknown[] }>;
  } | undefined,
): string {
  if (!payload) return "";

  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBody(payload.body.data);
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        return decodeBody(part.body.data);
      }
    }
    for (const part of payload.parts) {
      if (part.mimeType === "text/html" && part.body?.data) {
        return decodeBody(part.body.data);
      }
    }
  }

  return decodeBody(payload.body?.data);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformThread(thread: any, meta?: {
  priorityScore: number;
  priorityTier: PrismaPriorityTier;
  aiSummary?: string | null;
  suggestedAction?: string | null;
}): EmailThread {
  const messages = thread.messages ?? [];
  const latest = messages[messages.length - 1] ?? thread;
  const headers = latest.payload?.headers ?? [];
  const from = extractThreadHeader(messages, "From") ?? extractHeader(headers, "From") ?? "";
  const { name, email } = parseFromHeader(from);
  const subject = extractThreadHeader(messages, "Subject") ?? "(no subject)";
  const date =
    latest.internalDate instanceof Date
      ? latest.internalDate.toISOString()
      : extractThreadHeader(messages, "Date") ?? new Date().toISOString();
  const labelIds: string[] = latest.labelIds ?? thread.labelIds ?? [];
  const score = meta?.priorityScore ?? 50;

  return {
    id: thread.id,
    subject,
    snippet: thread.snippet ?? latest.snippet ?? "",
    from: name,
    fromEmail: email,
    date,
    unread: labelIds.includes("UNREAD"),
    labelIds,
    priorityScore: score,
    priorityTier: meta ? prismaTierToApp(meta.priorityTier) : scoreToTier(score),
    aiSummary: meta?.aiSummary ?? undefined,
    suggestedAction: meta?.suggestedAction ?? undefined,
  };
}
