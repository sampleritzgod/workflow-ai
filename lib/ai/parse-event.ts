import { addHours, addDays, nextFriday, setHours, setMinutes, parse, isValid } from "date-fns";
import type { ParsedEvent } from "@/types/calendar";

export function parseNaturalLanguageEvent(input: string, now = new Date()): ParsedEvent {
  const lower = input.toLowerCase().trim();

  let start = addHours(now, 1);
  let end = addHours(start, 1);
  let title = input;

  if (lower.includes("tomorrow")) {
    start = addDays(now, 1);
    end = addHours(start, 1);
    title = input.replace(/tomorrow/gi, "").trim();
  } else if (lower.includes("next friday") || lower.includes("friday")) {
    start = nextFriday(now);
    end = addHours(start, 1);
    title = input.replace(/next friday|friday/gi, "").trim();
  }

  const timeMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1], 10);
    const minutes = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const meridiem = timeMatch[3];

    if (meridiem === "pm" && hours < 12) hours += 12;
    if (meridiem === "am" && hours === 12) hours = 0;

    start = setMinutes(setHours(start, hours), minutes);
    end = addHours(start, 1);
  }

  title = title
    .replace(/\bat\s+\d{1,2}(?::\d{2})?\s*(am|pm)?/gi, "")
    .replace(/\b(tomorrow|next friday|friday|today)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!title) title = "New event";

  const withMatch = input.match(/with\s+([A-Za-z\s]+?)(?:\s+at|\s+on|\s+tomorrow|$)/i);
  const attendees = withMatch ? [withMatch[1].trim()] : undefined;

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    start: start.toISOString(),
    end: end.toISOString(),
    attendees,
  };
}

export function tryParseExplicitDate(input: string): Date | null {
  const parsed = parse(input, "yyyy-MM-dd HH:mm", new Date());
  return isValid(parsed) ? parsed : null;
}
