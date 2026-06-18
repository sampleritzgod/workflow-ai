"use client";

import { useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { TopBar } from "@/components/layout/top-bar";
import { ThreadList } from "@/components/inbox/thread-list";
import { ThreadDetail } from "@/components/inbox/thread-detail";
import { Button } from "@/components/ui/button";
import { useInbox, useThread } from "@/hooks/use-inbox";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useUiStore } from "@/stores/ui-store";

export default function InboxPage() {
  const queryClient = useQueryClient();
  const inbox = useInbox();
  const threads = useMemo(() => {
    const byId = new Map(
      inbox.data?.pages.flatMap((page) => page.threads).map((thread) => [thread.id, thread]),
    );
    return Array.from(byId.values());
  }, [inbox.data]);
  const selectedThreadId = useUiStore((s) => s.selectedThreadId);
  const selectThread = useUiStore((s) => s.selectThread);

  const { data: threadData, isLoading: threadLoading } = useThread(selectedThreadId);

  const threadIds = threads.map((t) => t.id);

  const handleArchive = useCallback(async () => {
    if (!selectedThreadId) return;
    await fetch(`/api/emails/${selectedThreadId}`, { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["emails"] });
    selectThread(null);
  }, [selectedThreadId, queryClient, selectThread]);

  const handleAnalyze = useCallback(async () => {
    await fetch("/api/emails/analyze", { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["emails"] });
  }, [queryClient]);

  useKeyboardShortcuts({
    threadIds,
    onArchive: handleArchive,
    onReply: () => {},
  });

  const selectedFromList = threads.find((t) => t.id === selectedThreadId);
  const displayedThread = threadData?.thread
    ? {
        ...threadData.thread,
        eventSuggestion:
          selectedFromList?.eventSuggestion ?? threadData.thread.eventSuggestion,
      }
    : (selectedFromList ?? null);

  return (
    <AppShell>
      <TopBar
        title="Priority Inbox"
        actions={
          <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={handleAnalyze}>
            <Sparkles className="h-3.5 w-3.5" />
            Analyze
          </Button>
        }
      />
      <div className="flex flex-1 min-h-0">
        <div className="w-80 shrink-0 border-r border-border flex flex-col min-h-0">
          <ThreadList
            threads={threads}
            isLoading={inbox.isLoading}
            isSyncing={Boolean(inbox.data?.pages[0]?.syncing)}
            hasNextPage={inbox.hasNextPage}
            isFetchingNextPage={inbox.isFetchingNextPage}
            onLoadMore={() => void inbox.fetchNextPage()}
            selectedId={selectedThreadId}
            onSelect={selectThread}
            error={inbox.error?.message}
          />
        </div>
        <div className="flex-1 min-w-0">
          <ThreadDetail
            thread={displayedThread}
            messages={threadData?.messages ?? []}
            isLoading={threadLoading}
            onArchive={handleArchive}
            onReply={() => {}}
          />
        </div>
      </div>
    </AppShell>
  );
}
