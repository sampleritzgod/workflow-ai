import { NextRequest, NextResponse } from "next/server";
import { processOAuthCallback } from "corsair/oauth";
import { getCorsair } from "@/lib/corsair/client";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const REDIRECT_URI = `${process.env.NEXTAUTH_URL}/api/oauth/callback`;

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const cookieState = request.cookies.get("oauth_state")?.value;
    const plugin = request.cookies.get("oauth_plugin")?.value;

    if (!code || !state || !cookieState || state !== cookieState) {
      const response = NextResponse.redirect(
        new URL("/onboarding?error=oauth_state", process.env.NEXTAUTH_URL!),
      );
      response.cookies.delete("oauth_state");
      response.cookies.delete("oauth_plugin");
      return response;
    }

    const result = await processOAuthCallback(getCorsair(), {
      code,
      state,
      redirectUri: REDIRECT_URI,
    });

    await prisma.integrationAccount.upsert({
      where: {
        userId_provider: { userId: user.id, provider: result.plugin },
      },
      create: {
        userId: user.id,
        provider: result.plugin,
        connectedAt: new Date(),
        lastSyncedAt: new Date(),
      },
      update: {
        lastSyncedAt: new Date(),
      },
    });

    const response = NextResponse.redirect(
      new URL("/onboarding?connected=" + result.plugin, process.env.NEXTAUTH_URL!),
    );
    response.cookies.delete("oauth_state");
    response.cookies.delete("oauth_plugin");
    return response;
  } catch {
    const response = NextResponse.redirect(
      new URL("/onboarding?error=oauth_failed", process.env.NEXTAUTH_URL!),
    );
    response.cookies.delete("oauth_state");
    response.cookies.delete("oauth_plugin");
    return response;
  }
}
