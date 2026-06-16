"use client";

import { useQuery } from "@tanstack/react-query";
import { startOfDay, endOfDay, addDays } from "date-fns";
import type { CalendarEvent } from "@/types/calendar";

export function useCalendarEvents(daysAhead = 7) {
  const from = startOfDay(new Date()).toISOString();
  const to = endOfDay(addDays(new Date(), daysAhead)).toISOString();

  return useQuery({
    queryKey: ["calendar", "events", from, to],
    queryFn: async (): Promise<CalendarEvent[]> => {
      const res = await fetch(
        `/api/calendar/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      );
      if (!res.ok) throw new Error("Failed to load calendar");
      const data = await res.json();
      return data.events;
    },
  });
}
