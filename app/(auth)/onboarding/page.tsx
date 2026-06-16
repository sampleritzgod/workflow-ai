"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Mail, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIntegrationStatus } from "@/hooks/use-inbox";

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: integrations, refetch } = useIntegrationStatus();

  useEffect(() => {
    refetch();
  }, [searchParams, refetch]);

  useEffect(() => {
    if (integrations?.gmail && integrations?.googlecalendar) {
      const timer = setTimeout(() => router.push("/inbox"), 1500);
      return () => clearTimeout(timer);
    }
  }, [integrations, router]);

  const connected = searchParams.get("connected");
  const error = searchParams.get("error");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold text-center">Connect your accounts</h1>
        <p className="mt-2 text-sm text-muted-foreground text-center">
          FlowMail needs access to Gmail and Google Calendar to work.
        </p>

        {connected && (
          <p className="mt-4 text-center text-sm text-green-600">
            Successfully connected {connected}!
          </p>
        )}
        {error && (
          <p className="mt-4 text-center text-sm text-destructive">
            Connection failed. Please try again.
          </p>
        )}

        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-border p-4">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-sm">Gmail</p>
                <p className="text-xs text-muted-foreground">Read and manage emails</p>
              </div>
            </div>
            {integrations?.gmail ? (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            ) : (
              <Button size="sm" render={<a href="/api/connect?plugin=gmail" />}>
                Connect
              </Button>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border p-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-sm">Google Calendar</p>
                <p className="text-xs text-muted-foreground">Create and view events</p>
              </div>
            </div>
            {integrations?.googlecalendar ? (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            ) : (
              <Button size="sm" render={<a href="/api/connect?plugin=googlecalendar" />}>
                Connect
              </Button>
            )}
          </div>
        </div>

        {integrations?.gmail && (
          <Button className="mt-6 w-full" onClick={() => router.push("/inbox")}>
            {integrations.googlecalendar ? "Enter FlowMail" : "Continue to Inbox"}
          </Button>
        )}
      </div>
    </div>
  );
}
