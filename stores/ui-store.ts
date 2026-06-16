import { create } from "zustand";

type FocusedPane = "list" | "detail" | "sidebar";

interface UiState {
  selectedThreadId: string | null;
  focusedPane: FocusedPane;
  isComposeOpen: boolean;
  isShortcutHelpOpen: boolean;
  selectThread: (id: string | null) => void;
  setFocusedPane: (pane: FocusedPane) => void;
  toggleCompose: () => void;
  setShortcutHelpOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  selectedThreadId: null,
  focusedPane: "list",
  isComposeOpen: false,
  isShortcutHelpOpen: false,
  selectThread: (id) => set({ selectedThreadId: id, focusedPane: "detail" }),
  setFocusedPane: (pane) => set({ focusedPane: pane }),
  toggleCompose: () => set((s) => ({ isComposeOpen: !s.isComposeOpen })),
  setShortcutHelpOpen: (open) => set({ isShortcutHelpOpen: open }),
}));
