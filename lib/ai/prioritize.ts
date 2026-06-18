import { prisma } from "@/lib/db/prisma";
import { scoreThreadPriority } from "@/lib/email/priority";

export interface ThreadInput {
  id: string;
  subject: string;
  snippet: string;
  from: string;
}

export async function analyzeThreadsForUser(
  userId: string,
  threads: ThreadInput[],
  options: { force?: boolean } = {},
) {
  const analyzedAt = new Date();

  return prisma.$transaction(
    threads.map((thread) => {
      const { score, tier, summary, action } = scoreThreadPriority(thread);
      const data = {
        priorityScore: score,
        priorityTier: tier,
        aiSummary: summary,
        suggestedAction: action,
        analyzedAt,
      };

      return prisma.threadMeta.upsert({
        where: { userId_gmailThreadId: { userId, gmailThreadId: thread.id } },
        create: {
          userId,
          gmailThreadId: thread.id,
          subject: thread.subject,
          sender: thread.from,
          snippet: thread.snippet,
          ...data,
        },
        update: options.force
          ? data
          : {
              priorityScore: score,
              priorityTier: tier,
              aiSummary: summary,
              suggestedAction: action,
              analyzedAt,
            },
      });
    }),
  );
}

export async function getAnalysisCandidates(userId: string, limit = 25): Promise<ThreadInput[]> {
  const rows = await prisma.threadMeta.findMany({
    where: { userId, analyzedAt: null },
    orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
    take: limit,
    select: {
      gmailThreadId: true,
      subject: true,
      snippet: true,
      sender: true,
    },
  });

  return rows.map((row) => ({
    id: row.gmailThreadId,
    subject: row.subject,
    snippet: row.snippet,
    from: row.sender,
  }));
}

export async function analyzeThreadIfNeeded(userId: string, thread: ThreadInput) {
  const existing = await prisma.threadMeta.findUnique({
    where: { userId_gmailThreadId: { userId, gmailThreadId: thread.id } },
    select: { analyzedAt: true },
  });

  if (existing?.analyzedAt) return null;
  const [result] = await analyzeThreadsForUser(userId, [thread]);
  return result;
}
