import { extractCalendarEventFromEmail } from "@/lib/ai/extract-event";
import type { EventConfidence } from "@/lib/ai/extract-event";
import { fetchThread } from "@/lib/email/fetch-threads";
import { isMarketingOrIgnoredEmail } from "@/lib/email/is-marketing-email";
import { prisma } from "@/lib/db/prisma";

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
  const data = await fetchThread(userId, threadId);
  return scanThreadDataForEventSuggestion(userId, threadId, data);
}

export async function scanThreadDataForEventSuggestion(
  userId: string,
  threadId: string,
  data: Awaited<ReturnType<typeof fetchThread>>,
) {
  const existing = await prisma.eventSuggestion.findUnique({
    where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
  });

  if (existing) {
    return existing;
  }

  const { thread, messages } = data;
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
    await prisma.eventSuggestion.create({
      data: {
        userId,
        gmailThreadId: threadId,
        status: "REJECTED",
        confidenceScore: 0,
        confidenceTier: extracted.confidence,
        eventDraft: {},
        reason: extracted.reason ?? "No calendar event detected",
        resolvedAt: new Date(),
      },
    });
    return null;
  }

  const confidenceScore = confidenceToScore(extracted.confidence);
  const eventDraft = JSON.parse(JSON.stringify(extracted.event));

  const suggestion = await prisma.eventSuggestion.create({
    data: {
      userId,
      gmailThreadId: threadId,
      status: "PENDING",
      confidenceScore,
      confidenceTier: extracted.confidence,
      eventDraft,
      reason: extracted.reason,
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
