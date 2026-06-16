import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { fetchThread } from "@/lib/email/fetch-threads";
import { extractCalendarEventFromEmail } from "@/lib/ai/extract-event";
import { isMarketingOrIgnoredEmail } from "@/lib/email/is-marketing-email";
import type { ParsedEvent } from "@/types/calendar";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const user = await requireUser();
    const { threadId } = await params;

    const pending = await prisma.eventSuggestion.findUnique({
      where: { userId_gmailThreadId: { userId: user.id, gmailThreadId: threadId } },
    });

    if (pending?.status === "PENDING") {
      const draft = pending.eventDraft as unknown as ParsedEvent;
      return NextResponse.json({
        threadId,
        detected: true,
        confidence: pending.confidenceTier,
        confidenceScore: pending.confidenceScore,
        reason: pending.reason,
        suggestionId: pending.id,
        event: draft,
      });
    }

    const { thread, messages } = await fetchThread(user.id, threadId);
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
      return NextResponse.json({
        threadId,
        detected: false,
        confidence: "low",
        reason: "Ignored: newsletter/promotion/receipt/marketing",
      });
    }

    const result = await extractCalendarEventFromEmail(emailInput);

    if (result.detected) {
      console.log("EMAIL_EVENT_DETECTED", {
        threadId,
        confidence: result.confidence,
        title: result.event?.title,
      });
    }

    return NextResponse.json({ threadId, ...result });
  } catch (error) {
    console.error("EMAIL_EVENT_DETECTION_FAILED", error);
    const message = error instanceof Error ? error.message : "Failed to extract event";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
