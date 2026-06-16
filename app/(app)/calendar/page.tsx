"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarPlus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { TopBar } from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCalendarEvents } from "@/hooks/use-calendar";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import type { CalendarEvent } from "@/types/calendar";

export default function CalendarPage() {
  const { data: events = [], isLoading, refetch } = useCalendarEvents();
  const [nlInput, setNlInput] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [lastCreated, setLastCreated] = useState<CalendarEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  useKeyboardShortcuts();

  async function handleNlCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!nlInput.trim()) return;

    console.log("CALENDAR_CREATE_CLICK", { input: nlInput });
    setIsCreating(true);
    setError(null);

    try {
      const res = await fetch("/api/calendar/nl-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: nlInput }),
      });
      console.log("CALENDAR_CREATE_RESPONSE", res.status);

      if (!res.ok) {
        const data = await res.json();
        console.error("CALENDAR_CREATE_ERROR_RESPONSE", data);
        throw new Error(data.error ?? "Failed to create event");
      }

      const data = await res.json();
      console.log("CALENDAR_CREATE_SUCCESS", data);
      setLastCreated(data.event);
      setNlInput("");
      refetch();
    } catch (err) {
      console.error("CALENDAR_CREATE_EXCEPTION", err);
      setError(err instanceof Error ? err.message : "Failed to create event");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <AppShell>
      <TopBar title="Calendar" />
      <div className="flex flex-1 flex-col min-h-0 p-6 gap-6 max-w-2xl">
        <form onSubmit={handleNlCreate} className="flex gap-2">
          <div className="relative flex-1">
            <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder='Try "Lunch with Alex tomorrow at noon"'
              value={nlInput}
              onChange={(e) => setNlInput(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={isCreating}>
            <CalendarPlus className="h-4 w-4" />
            Create
          </Button>
        </form>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {lastCreated && (
          <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm">
            Created: <strong>{lastCreated.title}</strong>
          </div>
        )}

        <ScrollArea className="flex-1">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming events.</p>
          ) : (
            <div className="space-y-2">
              {events.map((event) => {
                let timeLabel = "";
                try {
                  timeLabel = format(parseISO(event.start), "EEE, MMM d · h:mm a");
                } catch {
                  timeLabel = event.start;
                }

                return (
                  <div
                    key={event.id}
                    className="rounded-lg border border-border p-4 hover:bg-accent/30 transition-colors"
                  >
                    <p className="font-medium text-sm">{event.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{timeLabel}</p>
                    {event.location && (
                      <p className="text-xs text-muted-foreground mt-0.5">{event.location}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>
    </AppShell>
  );
}
