"use client";

import { CheckCircle2, Mail, Calendar } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { TopBar } from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { useIntegrationStatus } from "@/hooks/use-inbox";

export default function SettingsPage() {
  const { data: integrations } = useIntegrationStatus();

  return (
    <AppShell>
      <TopBar title="Settings" />
      <div className="p-6 max-w-lg space-y-6">
        <section>
          <h2 className="text-sm font-semibold mb-4">Connected Accounts</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-border p-4">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm font-medium">Gmail</span>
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
                <span className="text-sm font-medium">Google Calendar</span>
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
        </section>

        <section>
          <h2 className="text-sm font-semibold mb-2">Keyboard Shortcuts</h2>
          <p className="text-sm text-muted-foreground">
            Press <kbd className="rounded border px-1.5 py-0.5 font-mono text-xs">?</kbd> anywhere
            in the app to view all shortcuts.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
