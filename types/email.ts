export type PriorityTier = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface EventSuggestionSummary {
  id: string;
  confidenceScore: number;
  confidenceTier: "high" | "medium" | "low";
  title: string;
  start: string;
  end: string;
  location?: string;
  reason?: string;
}

export interface EmailThread {
  id: string;
  subject: string;
  snippet: string;
  from: string;
  fromEmail: string;
  date: string;
  unread: boolean;
  labelIds: string[];
  priorityScore: number;
  priorityTier: PriorityTier;
  aiSummary?: string;
  suggestedAction?: string;
  eventSuggestion?: EventSuggestionSummary;
}

export interface EmailMessage {
  id: string;
  threadId: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  date: string;
}

export interface InboxPage {
  threads: EmailThread[];
  nextCursor: string | null;
  hasMore: boolean;
  syncing: boolean;
}

export interface IntegrationStatus {
  gmail: boolean;
  googlecalendar: boolean;
}
