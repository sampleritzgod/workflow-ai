import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { createCalendarEvent, fetchCalendarEvents } from "@/lib/calendar/fetch-events";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");

    if (!from || !to) {
      return NextResponse.json({ error: "from and to are required" }, { status: 400 });
    }

    const events = await fetchCalendarEvents(user.id, from, to);
    return NextResponse.json({ events });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch events";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

const CreateEventSchema = z.object({
  title: z.string().min(1),
  start: z.string().min(1),
  end: z.string().min(1),
  description: z.string().optional(),
  location: z.string().optional(),
  attendees: z.array(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const payload = CreateEventSchema.parse(body);

    const event = await createCalendarEvent(user.id, payload);
    console.log("EMAIL_EVENT_CREATED", { eventId: event.id, title: event.title });
    return NextResponse.json({ event });
  } catch (error) {
    console.error("EMAIL_EVENT_CREATION_FAILED", error);
    const message = error instanceof Error ? error.message : "Failed to create event";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
