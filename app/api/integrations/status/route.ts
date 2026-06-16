import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    const user = await requireUser();

    const accounts = await prisma.integrationAccount.findMany({
      where: { userId: user.id },
      select: { provider: true },
    });

    const providers = new Set(accounts.map((a) => a.provider));

    return NextResponse.json({
      gmail: providers.has("gmail"),
      googlecalendar: providers.has("googlecalendar"),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch status";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
