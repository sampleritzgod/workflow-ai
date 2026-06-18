import type { PriorityTier } from "@/types/email";

export interface PriorityInput {
  subject: string;
  snippet: string;
  from: string;
}

export function scoreToTier(score: number): PriorityTier {
  if (score >= 80) return "CRITICAL";
  if (score >= 60) return "HIGH";
  if (score >= 40) return "MEDIUM";
  return "LOW";
}

export function scoreThreadPriority(thread: PriorityInput): {
  score: number;
  tier: PriorityTier;
  summary: string;
  action: string;
} {
  const text = `${thread.subject} ${thread.snippet} ${thread.from}`.toLowerCase();
  let score = 50;

  if (text.includes("urgent") || text.includes("asap") || text.includes("immediately")) score += 25;
  if (text.includes("invoice") || text.includes("payment") || text.includes("deadline")) score += 15;
  if (text.includes("meeting") || text.includes("calendar") || text.includes("schedule")) score += 10;
  if (text.includes("newsletter") || text.includes("unsubscribe") || text.includes("promo")) score -= 20;
  if (text.includes("noreply") || text.includes("no-reply")) score -= 10;

  score = Math.max(0, Math.min(100, score));
  const tier = scoreToTier(score);
  const summary = thread.snippet.slice(0, 120);
  let action = "review";

  if (tier === "CRITICAL" || tier === "HIGH") action = "reply";
  if (text.includes("meeting")) action = "schedule";
  if (text.includes("newsletter")) action = "archive";

  return { score, tier, summary, action };
}
