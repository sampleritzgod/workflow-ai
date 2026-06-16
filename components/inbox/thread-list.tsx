"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ThreadListItem } from "@/components/inbox/thread-list-item";
import type { EmailThread } from "@/types/email";

interface ThreadListProps {
  threads: EmailThread[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  error?: string | null;
}

export function ThreadList({
  threads,
  isLoading,
  selectedId,
  onSelect,
  error,
}: ThreadListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-destructive mb-2">{error}</p>
        <p className="text-xs text-muted-foreground">
          Make sure Gmail is connected in Settings or Onboarding.
        </p>
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        Your priority inbox is empty.
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      {threads.map((thread) => (
        <ThreadListItem
          key={thread.id}
          thread={thread}
          isSelected={selectedId === thread.id}
          onClick={() => onSelect(thread.id)}
        />
      ))}
    </ScrollArea>
  );
}
