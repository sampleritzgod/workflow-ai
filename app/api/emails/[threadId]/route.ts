import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { fetchThread, archiveThread } from "@/lib/email/fetch-threads";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const user = await requireUser();
    const { threadId } = await params;
    const data = await fetchThread(user.id, threadId);
    return NextResponse.json(data);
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
