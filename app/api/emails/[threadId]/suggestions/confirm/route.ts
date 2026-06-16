import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { confirmEventSuggestion } from "@/lib/email/event-suggestions";

const ConfirmSchema = z.object({
  title: z.string().min(1).optional(),
  start: z.string().min(1).optional(),
  end: z.string().min(1).optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  attendees: z.array(z.string()).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const user = await requireUser();
    const { threadId } = await params;
    const body = await request.json().catch(() => ({}));
    const overrides = ConfirmSchema.parse(body);

    const { event } = await confirmEventSuggestion(user.id, threadId, overrides);
    return NextResponse.json({ event });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to confirm event";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
