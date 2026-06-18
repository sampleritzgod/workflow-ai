import { Badge } from "@/components/ui/badge";
import { CalendarPlus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import type { EmailThread } from "@/types/email";
import { PriorityBadge } from "@/components/inbox/priority-badge";
import { Button } from "@/components/ui/button";

interface ThreadListItemProps {
  thread: EmailThread;
  isSelected: boolean;
  onClick: () => void;
}

export function ThreadListItem({ thread, isSelected, onClick }: ThreadListItemProps) {
  let relativeDate = "";
  try {
    relativeDate = formatDistanceToNow(new Date(thread.date), { addSuffix: true });
  } catch {
    relativeDate = "";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "h-24 w-full overflow-hidden text-left px-4 py-3 border-b border-border transition-colors",
        isSelected ? "bg-accent" : "hover:bg-accent/50",
        thread.unread && "font-medium",
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <span className={cn("text-sm truncate", thread.unread && "text-foreground")}>
          {thread.from}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground">{relativeDate}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="opacity-70 hover:opacity-100"
            title="Add to Calendar"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClick();
            }}
          >
            <CalendarPlus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2 mb-1 flex-wrap">
        <p className="text-sm truncate flex-1 min-w-0">{thread.subject}</p>
        {thread.eventSuggestion && (
          <Badge
            variant="secondary"
            className="shrink-0 text-[10px] uppercase tracking-wide bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30"
          >
            Suggested Event · {thread.eventSuggestion.confidenceScore}
          </Badge>
        )}
        <PriorityBadge tier={thread.priorityTier} score={thread.priorityScore} />
      </div>
      <p className="text-xs text-muted-foreground truncate">{thread.snippet}</p>
    </button>
  );
}
