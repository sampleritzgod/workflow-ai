"use client";

import { Archive, Clock, Reply } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AiSummaryCard } from "@/components/inbox/ai-summary-card";
import { AddToCalendarDialog } from "@/components/inbox/add-to-calendar-dialog";
import type { EmailMessage, EmailThread } from "@/types/email";

interface ThreadDetailProps {
  thread: EmailThread | null;
  messages: EmailMessage[];
  isLoading: boolean;
  onArchive: () => void;
  onReply: () => void;
}

export function ThreadDetail({
  thread,
  messages,
  isLoading,
  onArchive,
  onReply,
}: ThreadDetailProps) {
  if (!thread && isLoading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Select a thread to read
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between border-b border-border px-6 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold truncate">{thread.subject}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {thread.from} &lt;{thread.fromEmail}&gt;
          </p>
        </div>
        <div className="flex items-center gap-1 ml-4 shrink-0">
          <AddToCalendarDialog
            thread={thread}
            threadId={thread.id}
            eventSuggestion={thread.eventSuggestion}
          />
          <Button variant="ghost" size="icon-sm" onClick={onArchive} title="Archive (e)">
            <Archive className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" title="Snooze (h)">
            <Clock className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onReply} title="Reply (r)">
            <Reply className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <AiSummaryCard thread={thread} />

      <ScrollArea className="flex-1 px-6 pb-6">
        {isLoading && messages.length === 0 && (
          <div className="flex flex-col gap-3 pt-6">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}
        {messages.map((msg) => {
          let formattedDate = msg.date;
          try {
            formattedDate = format(new Date(msg.date), "MMM d, yyyy 'at' h:mm a");
          } catch {
            // keep raw
          }

          return (
            <div key={msg.id} className="mb-6 border-b border-border pb-6 last:border-0">
              <div className="mb-3">
                <p className="text-sm font-medium">{msg.from}</p>
                <p className="text-xs text-muted-foreground">{formattedDate}</p>
              </div>
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: msg.body }}
              />
            </div>
          );
        })}
      </ScrollArea>
    </div>
  );
}
