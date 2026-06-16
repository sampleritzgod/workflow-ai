export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  attendees?: string[];
  htmlLink?: string;
}

export interface ParsedEvent {
  title: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  attendees?: string[];
}
