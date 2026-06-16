import { getTenantCorsair } from "@/lib/corsair/tenant";
import type { CalendarEvent } from "@/types/calendar";

export async function fetchCalendarEvents(
  userId: string,
  timeMin: string,
  timeMax: string,
): Promise<CalendarEvent[]> {
  const tenant = await getTenantCorsair(userId);

  const response = await tenant.googlecalendar.api.events.getMany({
    calendarId: "primary",
    timeMin,
    timeMax,
    singleEvents: true,
    orderBy: "startTime",
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (response.items ?? []).map((event: any) => ({
    id: event.id ?? "",
    title: event.summary ?? "(no title)",
    description: event.description ?? undefined,
    location: event.location ?? undefined,
    start: event.start?.dateTime ?? event.start?.date ?? "",
    end: event.end?.dateTime ?? event.end?.date ?? "",
    attendees: event.attendees?.map((a: { email?: string }) => a.email ?? "").filter(Boolean),
    htmlLink: event.htmlLink ?? undefined,
  }));
}

export async function createCalendarEvent(
  userId: string,
  event: {
    title: string;
    description?: string;
    location?: string;
    start: string;
    end: string;
    attendees?: string[];
  },
) {
  console.log("CREATE_CALENDAR_EVENT: start", { userId, title: event.title, start: event.start, end: event.end });
  const tenant = await getTenantCorsair(userId);
  console.log("CREATE_CALENDAR_EVENT: got tenant");

  const response = await tenant.googlecalendar.api.events.create({
    calendarId: "primary",
    event: {
      summary: event.title,
      description: event.description,
      location: event.location,
      start: { dateTime: event.start },
      end: { dateTime: event.end },
      attendees: event.attendees?.map((email) => ({ email })),
    },
  });
  console.log("CREATE_CALENDAR_EVENT: response", { id: response.id, summary: response.summary });

  return {
    id: response.id ?? "",
    title: response.summary ?? event.title,
    description: response.description ?? undefined,
    location: response.location ?? undefined,
    start: response.start?.dateTime ?? event.start,
    end: response.end?.dateTime ?? event.end,
    htmlLink: response.htmlLink ?? undefined,
  } satisfies CalendarEvent;
}
