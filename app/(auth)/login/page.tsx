"use client";

import { signIn } from "next-auth/react";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Zap className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">Welcome to FlowMail AI</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to connect your Gmail and Google Calendar.
        </p>
        <Button
          className="mt-8 w-full"
          size="lg"
          onClick={() => signIn("google", { callbackUrl: "/onboarding" })}
        >
          Continue with Google
        </Button>
      </div>
    </div>
  );
}
