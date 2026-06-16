import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { fetchCalendarEvents } from "@/lib/calendar/fetch-events";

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
