import { extractCalendarEventFromEmail } from "@/lib/ai/extract-event";
import type { EventConfidence } from "@/lib/ai/extract-event";
import { fetchThread } from "@/lib/email/fetch-threads";
import { isMarketingOrIgnoredEmail } from "@/lib/email/is-marketing-email";
import { prisma } from "@/lib/db/prisma";

const SCAN_BATCH_SIZE = 10;

function confidenceToScore(tier: EventConfidence): number {
  switch (tier) {
    case "high":
      return 85;
    case "medium":
      return 60;
    case "low":
      return 35;
  }
}

export async function scanThreadForEventSuggestion(userId: string, threadId: string) {
  const existing = await prisma.eventSuggestion.findUnique({
    where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
  });

  if (existing && existing.status !== "PENDING") {
    return existing;
  }

  const { thread, messages } = await fetchThread(userId, threadId);
  const latest = messages[messages.length - 1];

  const emailInput = {
    subject: thread.subject,
    from: `${thread.from} <${thread.fromEmail}>`,
    to: latest?.to,
    date: latest?.date,
    body: latest?.body ?? thread.snippet ?? "",
    snippet: thread.snippet,
    labelIds: thread.labelIds,
  };

  if (isMarketingOrIgnoredEmail(emailInput)) {
    if (existing) {
      return prisma.eventSuggestion.update({
        where: { id: existing.id },
        data: {
          status: "REJECTED",
          resolvedAt: new Date(),
          reason: "Ignored: newsletter/promotion/receipt/marketing",
        },
      });
    }
    await prisma.eventSuggestion.create({
      data: {
        userId,
        gmailThreadId: threadId,
        status: "REJECTED",
        confidenceScore: 0,
        confidenceTier: "low",
        eventDraft: {},
        reason: "Ignored: newsletter/promotion/receipt/marketing",
        resolvedAt: new Date(),
      },
    });
    return null;
  }

  const extracted = await extractCalendarEventFromEmail(emailInput);

  if (!extracted.detected || !extracted.event) {
    if (existing?.status === "PENDING") {
      return prisma.eventSuggestion.update({
        where: { id: existing.id },
        data: {
          status: "REJECTED",
          resolvedAt: new Date(),
          reason: extracted.reason ?? "No calendar event detected",
        },
      });
    }
    return null;
  }

  const confidenceScore = confidenceToScore(extracted.confidence);
  const eventDraft = JSON.parse(JSON.stringify(extracted.event));

  const suggestion = await prisma.eventSuggestion.upsert({
    where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
    create: {
      userId,
      gmailThreadId: threadId,
      status: "PENDING",
      confidenceScore,
      confidenceTier: extracted.confidence,
      eventDraft,
      reason: extracted.reason,
    },
    update: {
      status: "PENDING",
      confidenceScore,
      confidenceTier: extracted.confidence,
      eventDraft,
      reason: extracted.reason,
      resolvedAt: null,
      calendarEventId: null,
      scannedAt: new Date(),
    },
  });

  console.log("EVENT_SUGGESTED", {
    threadId,
    confidenceScore,
    confidenceTier: extracted.confidence,
    title: extracted.event.title,
  });

  return suggestion;
}

export async function scanThreadsForEventSuggestions(userId: string, threadIds: string[]) {
  const unscanned = [];

  for (const threadId of threadIds) {
    const existing = await prisma.eventSuggestion.findUnique({
      where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
      select: { id: true, status: true },
    });
    if (!existing) {
      unscanned.push(threadId);
    }
  }

  const batch = unscanned.slice(0, SCAN_BATCH_SIZE);
  const results = await Promise.allSettled(
    batch.map((threadId) => scanThreadForEventSuggestion(userId, threadId)),
  );

  return results;
}

export async function getPendingSuggestionsForThreads(userId: string, threadIds: string[]) {
  return prisma.eventSuggestion.findMany({
    where: {
      userId,
      gmailThreadId: { in: threadIds },
      status: "PENDING",
    },
  });
}
