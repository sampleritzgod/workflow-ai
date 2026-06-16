import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { fetchPriorityThreads } from "@/lib/email/fetch-threads";

export async function GET() {
  try {
    const user = await requireUser();
    const threads = await fetchPriorityThreads(user.id);
    return NextResponse.json({ threads });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch emails";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
