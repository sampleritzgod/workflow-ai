import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { parseNaturalLanguageEvent } from "@/lib/ai/parse-event";
import { createCalendarEvent } from "@/lib/calendar/fetch-events";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: NextRequest) {
  try {
    console.log("NL_CREATE_ROUTE: start");
    const user = await requireUser();
    console.log("NL_CREATE_ROUTE: user", { id: user.id });
    const { input } = await request.json();
    console.log("NL_CREATE_ROUTE: input", input);

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "input is required" }, { status: 400 });
    }

    const parsed = parseNaturalLanguageEvent(input);
    console.log("NL_CREATE_ROUTE: parsed", parsed);

    const nlRecord = await prisma.naturalLanguageCommand.create({
      data: {
        userId: user.id,
        rawInput: input,
        parsedPayload: parsed as object,
        status: "PARSED",
      },
    });
    console.log("NL_CREATE_ROUTE: nlRecord", { id: nlRecord.id });

    const event = await createCalendarEvent(user.id, {
      title: parsed.title,
      description: parsed.description,
      location: parsed.location,
      start: parsed.start,
      end: parsed.end,
      attendees: parsed.attendees,
    });
    console.log("NL_CREATE_ROUTE: created event", { id: event.id, title: event.title });

    await prisma.naturalLanguageCommand.update({
      where: { id: nlRecord.id },
      data: {
        status: "CREATED",
        calendarEventId: event.id,
      },
    });
    console.log("NL_CREATE_ROUTE: updated nlRecord");

    return NextResponse.json({ event, parsed });
  } catch (error) {
    console.error("NL_CREATE_ROUTE_ERROR", error);
    const message = error instanceof Error ? error.message : "Failed to create event";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
