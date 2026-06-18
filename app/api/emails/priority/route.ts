import { after, NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import {
  fetchCachedInboxPage,
  syncLatestGmailMetadata,
  syncOlderGmailMetadata,
} from "@/lib/email/fetch-threads";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const startedAt = performance.now();
    const cursor = request.nextUrl.searchParams.get("cursor");
    let page = await fetchCachedInboxPage(user.id, cursor);

    if (cursor && page.threads.length === 0 && page.hasMore) {
      await syncOlderGmailMetadata(user.id);
      page = await fetchCachedInboxPage(user.id, cursor);
    }

    if (!cursor && page.syncing) {
      after(async () => {
        try {
          await syncLatestGmailMetadata(user.id);
        } catch (error) {
          console.error("GMAIL_BACKGROUND_SYNC_FAILED", error);
        }
      });
    }

    const durationMs = Math.round((performance.now() - startedAt) * 10) / 10;
    return NextResponse.json(page, {
      headers: {
        "Server-Timing": `inbox-db;dur=${durationMs}`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch emails";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
