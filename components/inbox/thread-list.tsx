"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ThreadListItem } from "@/components/inbox/thread-list-item";
import type { EmailThread } from "@/types/email";

const ROW_HEIGHT = 96;
const OVERSCAN_ROWS = 6;

interface ThreadListProps {
  threads: EmailThread[];
  isLoading: boolean;
  isSyncing: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  error?: string | null;
}

export function ThreadList({
  threads,
  isLoading,
  isSyncing,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  selectedId,
  onSelect,
  error,
}: ThreadListProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const visibleRange = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN_ROWS);
    const visibleRows = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN_ROWS * 2;
    return {
      start,
      end: Math.min(threads.length, start + visibleRows),
    };
  }, [scrollTop, viewportHeight, threads.length]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const resizeObserver = new ResizeObserver(() => {
      setViewportHeight(viewport.clientHeight);
    });
    resizeObserver.observe(viewport);
    setViewportHeight(viewport.clientHeight);
    return () => resizeObserver.disconnect();
  }, []);

  if (isLoading || (isSyncing && threads.length === 0)) {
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
    <div
      ref={viewportRef}
      className="h-full overflow-y-auto"
      onScroll={(event) => {
        const viewport = event.currentTarget;
        setScrollTop(viewport.scrollTop);
        const remaining =
          viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
        if (
          remaining < ROW_HEIGHT * 5 &&
          hasNextPage &&
          !isFetchingNextPage
        ) {
          onLoadMore();
        }
      }}
    >
      <div
        className="relative"
        style={{
          height: threads.length * ROW_HEIGHT + (isFetchingNextPage ? 48 : 0),
        }}
      >
        <div
          className="absolute inset-x-0 top-0"
          style={{ transform: `translateY(${visibleRange.start * ROW_HEIGHT}px)` }}
        >
          {threads.slice(visibleRange.start, visibleRange.end).map((thread) => (
            <ThreadListItem
              key={thread.id}
              thread={thread}
              isSelected={selectedId === thread.id}
              onClick={() => onSelect(thread.id)}
            />
          ))}
        </div>
        {isFetchingNextPage && (
          <div className="absolute inset-x-0 bottom-0 p-3">
            <Skeleton className="h-6 w-full" />
          </div>
        )}
      </div>
    </div>
  );
}
