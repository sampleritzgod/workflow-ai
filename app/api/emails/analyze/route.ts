import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { fetchPriorityThreads } from "@/lib/email/fetch-threads";
import { analyzeThreadsForUser } from "@/lib/ai/prioritize";

export async function POST() {
  try {
    const user = await requireUser();
    const threads = await fetchPriorityThreads(user.id);

    const results = await analyzeThreadsForUser(
      user.id,
      threads.map((t) => ({
        id: t.id,
        subject: t.subject,
        snippet: t.snippet,
        from: t.from,
      })),
    );

    return NextResponse.json({ analyzed: results.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
