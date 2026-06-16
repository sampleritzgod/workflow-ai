export type PriorityTier = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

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

export interface IntegrationStatus {
  gmail: boolean;
  googlecalendar: boolean;
}
