import { prisma } from "@/lib/db/prisma";
import { createCalendarEvent } from "@/lib/calendar/fetch-events";
import type { ParsedEvent } from "@/types/calendar";

export async function confirmEventSuggestion(
  userId: string,
  threadId: string,
  overrides?: Partial<ParsedEvent>,
) {
  const suggestion = await prisma.eventSuggestion.findUnique({
    where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
  });

  if (!suggestion || suggestion.status !== "PENDING") {
    throw new Error("No pending event suggestion for this thread");
  }

  const draft = suggestion.eventDraft as unknown as ParsedEvent;
  const payload = { ...draft, ...overrides };

  const event = await createCalendarEvent(userId, {
    title: payload.title,
    description: payload.description,
    location: payload.location,
    start: payload.start,
    end: payload.end,
    attendees: payload.attendees,
  });

  await prisma.eventSuggestion.update({
    where: { id: suggestion.id },
    data: {
      status: "CONFIRMED",
      resolvedAt: new Date(),
      calendarEventId: event.id,
      eventDraft: payload,
    },
  });

  console.log("EVENT_CONFIRMED", {
    threadId,
    eventId: event.id,
    title: event.title,
    confidenceScore: suggestion.confidenceScore,
  });

  return { event, suggestion };
}

export async function rejectEventSuggestion(userId: string, threadId: string, reason?: string) {
  const suggestion = await prisma.eventSuggestion.findUnique({
    where: { userId_gmailThreadId: { userId, gmailThreadId: threadId } },
  });

  if (!suggestion) {
    throw new Error("No event suggestion for this thread");
  }

  if (suggestion.status === "REJECTED") {
    return suggestion;
  }

  const updated = await prisma.eventSuggestion.update({
    where: { id: suggestion.id },
    data: {
      status: "REJECTED",
      resolvedAt: new Date(),
      reason: reason ?? suggestion.reason ?? "Rejected by user",
    },
  });

  console.log("EVENT_REJECTED", { threadId, reason: updated.reason });

  return updated;
}
