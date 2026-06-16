import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { parseNaturalLanguageEvent } from "@/lib/ai/parse-event";
import { createCalendarEvent } from "@/lib/calendar/fetch-events";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const { input } = await request.json();

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "input is required" }, { status: 400 });
    }

    const parsed = parseNaturalLanguageEvent(input);

    const nlRecord = await prisma.naturalLanguageCommand.create({
      data: {
        userId: user.id,
        rawInput: input,
        parsedPayload: parsed as object,
        status: "PARSED",
      },
    });

    const event = await createCalendarEvent(user.id, {
      title: parsed.title,
      description: parsed.description,
      location: parsed.location,
      start: parsed.start,
      end: parsed.end,
      attendees: parsed.attendees,
    });

    await prisma.naturalLanguageCommand.update({
      where: { id: nlRecord.id },
      data: {
        status: "CREATED",
        calendarEventId: event.id,
      },
    });

    return NextResponse.json({ event, parsed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create event";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
