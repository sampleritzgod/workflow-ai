import { scoreToTier } from "@/lib/email/transform";
import { prisma } from "@/lib/db/prisma";
import type { PriorityTier } from "@/types/email";

interface ThreadInput {
  id: string;
  subject: string;
  snippet: string;
  from: string;
}

function heuristicScore(thread: ThreadInput): { score: number; tier: PriorityTier; summary: string; action: string } {
  const text = `${thread.subject} ${thread.snippet} ${thread.from}`.toLowerCase();
  let score = 50;

  if (text.includes("urgent") || text.includes("asap") || text.includes("immediately")) score += 25;
  if (text.includes("invoice") || text.includes("payment") || text.includes("deadline")) score += 15;
  if (text.includes("meeting") || text.includes("calendar") || text.includes("schedule")) score += 10;
  if (text.includes("newsletter") || text.includes("unsubscribe") || text.includes("promo")) score -= 20;
  if (text.includes("noreply") || text.includes("no-reply")) score -= 10;

  score = Math.max(0, Math.min(100, score));
  const tier = scoreToTier(score);

  let summary = thread.snippet.slice(0, 120);
  let action = "review";

  if (tier === "CRITICAL" || tier === "HIGH") action = "reply";
  if (text.includes("meeting")) action = "schedule";
  if (text.includes("newsletter")) action = "archive";

  return { score, tier, summary, action };
}

export async function analyzeThreadsForUser(userId: string, threads: ThreadInput[]) {
  const results = [];

  for (const thread of threads) {
    const { score, tier, summary, action } = heuristicScore(thread);

    const meta = await prisma.threadMeta.upsert({
      where: { userId_gmailThreadId: { userId, gmailThreadId: thread.id } },
      create: {
        userId,
        gmailThreadId: thread.id,
        priorityScore: score,
        priorityTier: tier,
        aiSummary: summary,
        suggestedAction: action,
        analyzedAt: new Date(),
      },
      update: {
        priorityScore: score,
        priorityTier: tier,
        aiSummary: summary,
        suggestedAction: action,
        analyzedAt: new Date(),
      },
    });

    results.push(meta);
  }

  return results;
}
