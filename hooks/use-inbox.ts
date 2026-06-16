"use client";

import { useQuery } from "@tanstack/react-query";
import type { EmailThread } from "@/types/email";

async function fetchPriorityThreads(): Promise<EmailThread[]> {
  const res = await fetch("/api/emails/priority");
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to load inbox");
  }
  const data = await res.json();
  return data.threads;
}

export function useInbox() {
  return useQuery({
    queryKey: ["emails", "priority"],
    queryFn: fetchPriorityThreads,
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
