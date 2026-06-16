import { z } from "zod";
import { parseNaturalLanguageEvent } from "@/lib/ai/parse-event";
import type { ParsedEvent } from "@/types/calendar";

export type EventConfidence = "high" | "medium" | "low";

export type ExtractedEmailEvent = {
  detected: boolean;
  confidence: EventConfidence;
  reason?: string;
  event?: (ParsedEvent & { timezone?: string });
};

export type EmailForExtraction = {
  subject: string;
  from: string;
  to?: string;
  date?: string;
  body: string;
};

const LlmResponseSchema = z.object({
  detected: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  reason: z.string().optional(),
  event: z
    .object({
      title: z.string(),
      start: z.string(), // ISO
      end: z.string(), // ISO
      timezone: z.string().optional(),
      attendees: z.array(z.string()).optional(),
      location: z.string().optional(),
      description: z.string().optional(),
    })
    .optional(),
});

function stripHtml(text: string) {
  return String(text)
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildPrompt(email: EmailForExtraction) {
  const cleanSubject = stripHtml(email.subject);
  const cleanBody = stripHtml(email.body);
  return [
    "You are an assistant that extracts calendar events from emails.",
    "Return JSON only, matching this schema:",
    JSON.stringify(
      {
        detected: true,
        confidence: "high",
        reason: "short string",
        event: {
          title: "string",
          start: "ISO-8601 datetime",
          end: "ISO-8601 datetime",
          timezone: "IANA timezone if known",
          attendees: ["email addresses if present"],
          location: "optional",
          description: "optional",
        },
      },
      null,
      2,
    ),
    "",
    "Rules:",
    "- Only set detected=true if the email is about a meeting/interview/appointment/deadline/reminder/event.",
    "- Ignore newsletters, promotions, receipts, marketing, and automated notifications.",
    "- If the date/time is ambiguous or missing, set confidence=low and include reason.",
    "- Prefer attendee emails when available; otherwise omit attendees.",
    "- If only a deadline date is mentioned (no time), set a default time of 09:00 in the sender timezone if known, otherwise UTC, and confidence=medium/low depending on ambiguity.",
    "",
    "Email:",
    `Subject: ${cleanSubject}`,
    `From: ${email.from}`,
    email.to ? `To: ${email.to}` : undefined,
    email.date ? `Date: ${email.date}` : undefined,
    "",
    cleanBody.slice(0, 8000),
  ]
    .filter(Boolean)
    .join("\n");
}

async function extractWithOpenAi(email: EmailForExtraction): Promise<ExtractedEmailEvent> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const prompt = buildPrompt(email);

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: "Return JSON only. No markdown." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI error (${res.status}): ${text}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  const parsedJson = typeof content === "string" ? JSON.parse(content) : content;
  const parsed = LlmResponseSchema.parse(parsedJson);

  if (!parsed.detected || !parsed.event) {
    return { detected: false, confidence: parsed.confidence, reason: parsed.reason };
  }

  return {
    detected: true,
    confidence: parsed.confidence,
    reason: parsed.reason,
    event: {
      title: parsed.event.title,
      description: parsed.event.description,
      location: parsed.event.location,
      start: parsed.event.start,
      end: parsed.event.end,
      attendees: parsed.event.attendees,
      timezone: parsed.event.timezone,
    },
  };
}

function extractHeuristically(email: EmailForExtraction): ExtractedEmailEvent {
  const cleanSubject = stripHtml(email.subject);
  const cleanBody = stripHtml(email.body);
  const text = `${cleanSubject}\n${cleanBody}`.toLowerCase();
  const mentionsEvent =
    /(meet|meeting|interview|appointment|schedule|calendar|invite|deadline|reminder|call|zoom|google meet)/i.test(
      text,
    );

  if (!mentionsEvent) {
    return { detected: false, confidence: "low", reason: "No event-like keywords detected." };
  }

  const parsed = parseNaturalLanguageEvent(`${cleanSubject}. ${cleanBody}`);
  const title = cleanSubject && cleanSubject.length <= 120 ? cleanSubject : parsed.title;

  // Heuristic confidence: if we didn’t find any explicit time tokens, keep low.
  const hasTimeToken = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.test(text);
  const confidence: EventConfidence = hasTimeToken ? "medium" : "low";

  return {
    detected: true,
    confidence,
    reason: confidence === "low" ? "Date/time seems ambiguous; please confirm." : undefined,
    event: { ...parsed, title },
  };
}

export async function extractCalendarEventFromEmail(email: EmailForExtraction): Promise<ExtractedEmailEvent> {
  try {
    if (process.env.OPENAI_API_KEY) {
      return await extractWithOpenAi(email);
    }
  } catch (err) {
    // fall back to heuristics
    console.warn("EMAIL_EVENT_EXTRACT_LLM_FAILED", err);
  }

  return extractHeuristically(email);
}

