export const SHORTCUTS = {
  nextThread: "j",
  prevThread: "k",
  openThread: "enter",
  archive: "e",
  snooze: "h",
  reply: "r",
  compose: "c",
  commandPalette: "mod+k",
  help: "?",
  goInbox: "g>i",
  goCalendar: "g>c",
  search: "/",
  escape: "escape",
} as const;

export const SHORTCUT_HELP = [
  { keys: ["j", "k"], description: "Next / previous thread" },
  { keys: ["Enter"], description: "Open selected thread" },
  { keys: ["e"], description: "Archive thread" },
  { keys: ["r"], description: "Reply" },
  { keys: ["c"], description: "Compose" },
  { keys: ["⌘", "K"], description: "Command palette" },
  { keys: ["g", "i"], description: "Go to inbox" },
  { keys: ["g", "c"], description: "Go to calendar" },
  { keys: ["?"], description: "Keyboard shortcuts" },
  { keys: ["Esc"], description: "Close modal" },
] as const;
