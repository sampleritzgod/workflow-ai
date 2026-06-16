import { Sparkles } from "lucide-react";
import { PriorityBadge } from "@/components/inbox/priority-badge";
import type { EmailThread } from "@/types/email";

interface AiSummaryCardProps {
  thread: EmailThread;
}

export function AiSummaryCard({ thread }: AiSummaryCardProps) {
  if (!thread.aiSummary) return null;

  return (
    <div className="mx-6 mb-4 rounded-lg border border-border bg-accent/30 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          AI Summary
        </span>
        <PriorityBadge tier={thread.priorityTier} />
      </div>
      <p className="text-sm leading-relaxed">{thread.aiSummary}</p>
      {thread.suggestedAction && (
        <p className="mt-2 text-xs text-muted-foreground">
          Suggested: <span className="font-medium text-foreground">{thread.suggestedAction}</span>
        </p>
      )}
    </div>
  );
}
