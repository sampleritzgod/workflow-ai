import { NextRequest, NextResponse } from "next/server";
import { generateOAuthUrl } from "corsair/oauth";
import { getCorsair } from "@/lib/corsair/client";
import { getCorsairTenantId } from "@/lib/corsair/tenant";
import { requireUser } from "@/lib/auth/session";

const REDIRECT_URI = `${process.env.NEXTAUTH_URL}/api/oauth/callback`;

const ALLOWED_PLUGINS = ["gmail", "googlecalendar"] as const;

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const plugin = request.nextUrl.searchParams.get("plugin");

    if (!plugin || !ALLOWED_PLUGINS.includes(plugin as (typeof ALLOWED_PLUGINS)[number])) {
      return NextResponse.json({ error: "Invalid plugin" }, { status: 400 });
    }

    const tenantId = await getCorsairTenantId(user.id);
    const { url, state } = await generateOAuthUrl(getCorsair(), plugin, {
      tenantId,
      redirectUri: REDIRECT_URI,
    });

    const response = NextResponse.redirect(url);
    response.cookies.set("oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 10,
    });
    response.cookies.set("oauth_plugin", plugin, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 10,
    });

    return response;
  } catch (error) {
    console.error("CONNECT_ROUTE_ERROR", error);
    const message = error instanceof Error ? error.message : String(error);
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
