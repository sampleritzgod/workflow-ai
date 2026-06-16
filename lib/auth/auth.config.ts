import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

export const authConfig = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;
      const protectedRoutes = ["/inbox", "/calendar", "/settings", "/onboarding"];
      const isProtected = protectedRoutes.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`),
      );

      if (isProtected) return isLoggedIn;
      if (pathname === "/login" && isLoggedIn) {
        return Response.redirect(new URL("/inbox", request.nextUrl));
      }
      return true;
    },
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        // `token.sub` is the canonical user id in a JWT session and is always
        // present; `token.id` is our custom claim and may be missing on older
        // or adapter-issued tokens. Fall back to `sub` so `id` is never undefined.
        session.user.id = (token.id as string | undefined) ?? token.sub!;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
} satisfies NextAuthConfig;
