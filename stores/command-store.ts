import { create } from "zustand";

type CommandContext = "global" | "inbox" | "thread" | "calendar";

interface CommandState {
  isOpen: boolean;
  query: string;
  context: CommandContext;
  open: () => void;
  close: () => void;
  setQuery: (query: string) => void;
  setContext: (context: CommandContext) => void;
}

export const useCommandStore = create<CommandState>((set) => ({
  isOpen: false,
  query: "",
  context: "global",
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false, query: "" }),
  setQuery: (query) => set({ query }),
  setContext: (context) => set({ context }),
}));
