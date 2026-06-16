"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useCommandStore } from "@/stores/command-store";
import { useUiStore } from "@/stores/ui-store";

export function CommandPalette() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOpen, close } = useCommandStore();
  const selectedThreadId = useUiStore((s) => s.selectedThreadId);

  async function archiveSelected() {
    if (!selectedThreadId) return;
    await fetch(`/api/emails/${selectedThreadId}`, { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["emails"] });
    close();
  }

  async function analyzeInbox() {
    await fetch("/api/emails/analyze", { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["emails"] });
    close();
  }

  return (
    <CommandDialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => { router.push("/inbox"); close(); }}>
            Go to Inbox
          </CommandItem>
          <CommandItem onSelect={() => { router.push("/calendar"); close(); }}>
            Go to Calendar
          </CommandItem>
          <CommandItem onSelect={() => { router.push("/settings"); close(); }}>
            Settings
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Email">
          <CommandItem onSelect={archiveSelected} disabled={!selectedThreadId}>
            Archive selected thread
          </CommandItem>
          <CommandItem onSelect={analyzeInbox}>
            Re-analyze inbox with AI
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Calendar">
          <CommandItem onSelect={() => { router.push("/calendar"); close(); }}>
            Create event with natural language
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
