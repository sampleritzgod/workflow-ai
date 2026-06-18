"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";
import type { InboxPage } from "@/types/email";

async function fetchInboxPage(cursor: string | null): Promise<InboxPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  const query = params.size > 0 ? `?${params.toString()}` : "";
  const res = await fetch(`/api/emails/priority${query}`);
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to load inbox");
  }
  return res.json();
}

export function useInbox() {
  return useInfiniteQuery({
    queryKey: ["emails", "priority"],
    queryFn: ({ pageParam }) => fetchInboxPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    refetchInterval: (query) => {
      const data = query.state.data as InfiniteData<InboxPage> | undefined;
      return data?.pages[0]?.syncing ? 1_000 : false;
    },
  });
}

export function useThread(threadId: string | null) {
  return useQuery({
    queryKey: ["emails", threadId],
    queryFn: async () => {
      const res = await fetch(`/api/emails/${threadId}`);
      if (!res.ok) throw new Error("Failed to load thread");
      return res.json();
    },
    enabled: !!threadId,
    staleTime: 5 * 60_000,
  });
}

export function useIntegrationStatus() {
  return useQuery({
    queryKey: ["integrations", "status"],
    queryFn: async () => {
      const res = await fetch("/api/integrations/status");
      if (!res.ok) throw new Error("Failed to load integration status");
      return res.json() as Promise<{ gmail: boolean; googlecalendar: boolean }>;
    },
  });
}
