"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { CommandPalette } from "@/components/command-palette/command-palette";
import { ShortcutHelpModal } from "@/components/shortcuts/shortcut-help-modal";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">{children}</div>
      <CommandPalette />
      <ShortcutHelpModal />
    </div>
  );
}
