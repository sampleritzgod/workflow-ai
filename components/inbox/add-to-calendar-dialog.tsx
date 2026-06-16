"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EmailThread, EventSuggestionSummary } from "@/types/email";

type ExtractResponse = {
  detected: boolean;
  confidence: "high" | "medium" | "low";
  confidenceScore?: number;
  reason?: string;
  suggestionId?: string;
  event?: {
    title: string;
    start: string;
    end: string;
    timezone?: string;
    attendees?: string[];
    location?: string;
    description?: string;
  };
};

type CreateEventPayload = {
  title: string;
  start: string;
  end: string;
  location?: string;
  description?: string;
  attendees?: string[];
};

export function AddToCalendarDialog({
  thread,
  threadId,
  eventSuggestion,
}: {
  thread: EmailThread;
  threadId: string;
  eventSuggestion?: EventSuggestionSummary;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extract, setExtract] = useState<ExtractResponse | null>(null);

  const draft = useMemo(() => extract?.event ?? null, [extract]);

  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [location, setLocation] = useState("");

  function hydrateFromSuggestion(suggestion: EventSuggestionSummary) {
    setTitle(suggestion.title);
    setStart(suggestion.start);
    setEnd(suggestion.end);
    setLocation(suggestion.location ?? "");
    setExtract({
      detected: true,
      confidence: suggestion.confidenceTier,
      confidenceScore: suggestion.confidenceScore,
      reason: suggestion.reason,
      suggestionId: suggestion.id,
      event: {
        title: suggestion.title,
        start: suggestion.start,
        end: suggestion.end,
        location: suggestion.location,
      },
    });
  }

  function hydrateFromExtract(next: ExtractResponse) {
    setTitle(next.event?.title ?? thread.subject);
    setStart(next.event?.start ?? "");
    setEnd(next.event?.end ?? "");
    setLocation(next.event?.location ?? "");
    setExtract(next);
  }

  function closeDialog() {
    setOpen(false);
  }

  async function rejectSuggestion() {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/emails/${threadId}/suggestions/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Rejected by user" }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to reject suggestion");
      }
      toast.message("Suggestion dismissed");
      await queryClient.invalidateQueries({ queryKey: ["emails"] });
      closeDialog();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reject suggestion");
    } finally {
      setLoading(false);
    }
  }

  async function confirmEvent(): Promise<boolean> {
    const finalPayload: CreateEventPayload = {
      title,
      start,
      end,
      location: location || undefined,
    };

    const useSuggestionFlow = Boolean(extract?.suggestionId || eventSuggestion);

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(
        useSuggestionFlow
          ? `/api/emails/${threadId}/suggestions/confirm`
          : "/api/calendar/events",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(finalPayload),
        },
      );

      const data = (await res.json()) as {
        event?: { id?: string; title?: string };
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error ?? "Failed to create event");
      }

      await queryClient.invalidateQueries({ queryKey: ["calendar"] });
      await queryClient.invalidateQueries({ queryKey: ["calendar", "events"] });
      await queryClient.invalidateQueries({ queryKey: ["emails"] });

      toast.success("Event added to Google Calendar", {
        description: data.event?.title ?? finalPayload.title,
      });

      closeDialog();
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to create event";
      console.error("EMAIL_EVENT_CREATION_FAILED", message);
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function runExtract() {
    if (eventSuggestion) {
      hydrateFromSuggestion(eventSuggestion);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/emails/${threadId}/extract-event`, { method: "POST" });
      const data = (await res.json()) as ExtractResponse | { error: string };
      if (!res.ok) throw new Error("error" in data ? data.error : "Extraction failed");

      hydrateFromExtract(data as ExtractResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to extract event");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open && eventSuggestion && !extract) {
      hydrateFromSuggestion(eventSuggestion);
    }
  }, [open, eventSuggestion, extract]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-2"
        onClick={() => {
          setOpen(true);
          void runExtract();
        }}
        title="Add to Calendar"
      >
        <CalendarPlus className="h-4 w-4" />
        {eventSuggestion ? "Review Suggestion" : "Add to Calendar"}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {eventSuggestion ? "Suggested Event" : "Add to Calendar"}
            </DialogTitle>
          </DialogHeader>

          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading event details…
            </div>
          )}

          {extract && !extract.detected && (
            <div className="rounded-lg border border-border p-3 text-sm text-muted-foreground">
              No event detected in this email.
            </div>
          )}

          {extract?.detected && (
            <div className="rounded-lg border border-border p-3 text-sm">
              <p className="font-medium">Confirm before adding to calendar</p>
              <p className="text-muted-foreground text-xs mt-1">
                Confidence:{" "}
                <span className="font-medium">
                  {extract.confidenceScore ?? extract.confidence}
                </span>
                {extract.reason ? ` · ${extract.reason}` : ""}
              </p>
            </div>
          )}

          {extract?.detected && (
            <div className="grid gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="event-title">Title</Label>
                <Input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="event-start">Start (ISO)</Label>
                <Input id="event-start" value={start} onChange={(e) => setStart(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="event-end">End (ISO)</Label>
                <Input id="event-end" value={end} onChange={(e) => setEnd(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="event-location">Location (optional)</Label>
                <Input
                  id="event-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => void rejectSuggestion()}
                  disabled={loading}
                >
                  Dismiss
                </Button>
                <Button
                  onClick={() => void confirmEvent()}
                  disabled={loading || !title || !start || !end}
                >
                  Add to Calendar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
