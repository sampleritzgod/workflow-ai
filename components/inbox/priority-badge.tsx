import { cn } from "@/lib/utils";
import type { PriorityTier } from "@/types/email";

const tierStyles: Record<PriorityTier, string> = {
  CRITICAL: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  HIGH: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
  MEDIUM: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
  LOW: "bg-muted text-muted-foreground border-border",
};

interface PriorityBadgeProps {
  tier: PriorityTier;
  score?: number;
  className?: string;
}

export function PriorityBadge({ tier, score, className }: PriorityBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        tierStyles[tier],
        className,
      )}
    >
      {tier}
      {score !== undefined && <span className="ml-1 opacity-70">{score}</span>}
    </span>
  );
}
