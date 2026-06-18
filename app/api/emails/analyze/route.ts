import { after, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import {
  analyzeThreadsForUser,
  getAnalysisCandidates,
} from "@/lib/ai/prioritize";

export async function POST() {
  try {
    const user = await requireUser();
    const candidates = await getAnalysisCandidates(user.id, 25);

    after(async () => {
      try {
        await analyzeThreadsForUser(user.id, candidates);
      } catch (error) {
        console.error("BACKGROUND_EMAIL_ANALYSIS_FAILED", error);
      }
    });

    return NextResponse.json({ queued: candidates.length }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
