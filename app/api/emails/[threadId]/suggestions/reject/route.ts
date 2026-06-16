import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { rejectEventSuggestion } from "@/lib/email/event-suggestions";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const user = await requireUser();
    const { threadId } = await params;
    const body = await request.json().catch(() => ({}));
    const reason = typeof body.reason === "string" ? body.reason : undefined;

    const suggestion = await rejectEventSuggestion(user.id, threadId, reason);
    return NextResponse.json({ suggestion });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to reject suggestion";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
