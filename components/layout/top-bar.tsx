"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCommandStore } from "@/stores/command-store";
import { useUiStore } from "@/stores/ui-store";

interface TopBarProps {
  title: string;
  actions?: React.ReactNode;
}

export function TopBar({ title, actions }: TopBarProps) {
  const openCommandPalette = useCommandStore((s) => s.open);
  const setShortcutHelpOpen = useUiStore((s) => s.setShortcutHelpOpen);

  return (
    <header className="flex h-12 items-center justify-between border-b border-border px-4 shrink-0">
      <h1 className="text-sm font-semibold">{title}</h1>
      <div className="flex items-center gap-2">
        {actions}
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-2 text-muted-foreground"
          onClick={openCommandPalette}
        >
          <Search className="h-3.5 w-3.5" />
          <span className="text-xs">Search</span>
          <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium sm:flex">
            ⌘K
          </kbd>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setShortcutHelpOpen(true)}
          title="Keyboard shortcuts"
        >
          <span className="text-xs font-mono">?</span>
        </Button>
      </div>
    </header>
  );
}
