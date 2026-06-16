"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/stores/ui-store";
import { useCommandStore } from "@/stores/command-store";

interface ShortcutHandlers {
  onArchive?: () => void;
  onReply?: () => void;
  threadIds?: string[];
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers = {}) {
  const router = useRouter();
  const { selectedThreadId, selectThread, setShortcutHelpOpen } = useUiStore();
  const { open: openCommandPalette } = useCommandStore();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        openCommandPalette();
        return;
      }

      if (isInput) return;

      if (e.key === "?") {
        e.preventDefault();
        setShortcutHelpOpen(true);
        return;
      }

      if (e.key === "Escape") {
        setShortcutHelpOpen(false);
        return;
      }

      if (e.key === "j" && handlers.threadIds?.length) {
        e.preventDefault();
        const idx = handlers.threadIds.indexOf(selectedThreadId ?? "");
        const next = handlers.threadIds[Math.min(idx + 1, handlers.threadIds.length - 1)];
        if (next) selectThread(next);
        return;
      }

      if (e.key === "k" && handlers.threadIds?.length) {
        e.preventDefault();
        const idx = handlers.threadIds.indexOf(selectedThreadId ?? "");
        const prev = handlers.threadIds[Math.max(idx - 1, 0)];
        if (prev) selectThread(prev);
        return;
      }

      if (e.key === "e" && selectedThreadId && handlers.onArchive) {
        e.preventDefault();
        handlers.onArchive();
        return;
      }

      if (e.key === "r" && selectedThreadId && handlers.onReply) {
        e.preventDefault();
        handlers.onReply();
        return;
      }

      if (e.key === "g") {
        const nextKey = (ev: KeyboardEvent) => {
          if (ev.key === "i") {
            ev.preventDefault();
            router.push("/inbox");
          }
          if (ev.key === "c") {
            ev.preventDefault();
            router.push("/calendar");
          }
          window.removeEventListener("keydown", nextKey);
        };
        window.addEventListener("keydown", nextKey, { once: true });
      }
    },
    [
      handlers,
      openCommandPalette,
      router,
      selectThread,
      selectedThreadId,
      setShortcutHelpOpen,
    ],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
