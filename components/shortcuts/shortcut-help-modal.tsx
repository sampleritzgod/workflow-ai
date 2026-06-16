"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SHORTCUT_HELP } from "@/config/shortcuts";
import { useUiStore } from "@/stores/ui-store";

export function ShortcutHelpModal() {
  const isOpen = useUiStore((s) => s.isShortcutHelpOpen);
  const setOpen = useUiStore((s) => s.setShortcutHelpOpen);

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          {SHORTCUT_HELP.map(({ keys, description }) => (
            <div key={description} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-muted-foreground">{description}</span>
              <div className="flex gap-1">
                {keys.map((key) => (
                  <kbd
                    key={key}
                    className="inline-flex h-6 min-w-6 items-center justify-center rounded border bg-muted px-1.5 font-mono text-xs"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
