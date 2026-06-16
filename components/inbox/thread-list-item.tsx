import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import type { EmailThread } from "@/types/email";
import { PriorityBadge } from "@/components/inbox/priority-badge";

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
        "w-full text-left px-4 py-3 border-b border-border transition-colors",
        isSelected ? "bg-accent" : "hover:bg-accent/50",
        thread.unread && "font-medium",
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <span className={cn("text-sm truncate", thread.unread && "text-foreground")}>
          {thread.from}
        </span>
        <span className="text-xs text-muted-foreground shrink-0">{relativeDate}</span>
      </div>
      <div className="flex items-center gap-2 mb-1">
        <p className="text-sm truncate flex-1">{thread.subject}</p>
        <PriorityBadge tier={thread.priorityTier} score={thread.priorityScore} />
      </div>
      <p className="text-xs text-muted-foreground truncate">{thread.snippet}</p>
    </button>
  );
}
