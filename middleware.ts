import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/inbox/:path*", "/calendar/:path*", "/settings/:path*", "/onboarding/:path*", "/login"],
};
