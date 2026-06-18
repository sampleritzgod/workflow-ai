import { after, NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { fetchThread, archiveThread } from "@/lib/email/fetch-threads";
import { analyzeThreadIfNeeded } from "@/lib/ai/prioritize";
import { scanThreadDataForEventSuggestion } from "@/lib/email/scan-event-suggestions";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const user = await requireUser();
    const startedAt = performance.now();
    const { threadId } = await params;
    const data = await fetchThread(user.id, threadId);

    after(async () => {
      const threadInput = {
        id: data.thread.id,
        subject: data.thread.subject,
        snippet: data.thread.snippet,
        from: data.thread.from,
      };
      const results = await Promise.allSettled([
        analyzeThreadIfNeeded(user.id, threadInput),
        scanThreadDataForEventSuggestion(user.id, threadId, data),
      ]);
      for (const result of results) {
        if (result.status === "rejected") {
          console.error("OPEN_THREAD_BACKGROUND_ANALYSIS_FAILED", result.reason);
        }
      }
    });

    const durationMs = Math.round((performance.now() - startedAt) * 10) / 10;
    return NextResponse.json(data, {
      headers: {
        "Server-Timing": `thread-open;dur=${durationMs}`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch thread";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const user = await requireUser();
    const { threadId } = await params;
    await archiveThread(user.id, threadId);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Archive failed";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
