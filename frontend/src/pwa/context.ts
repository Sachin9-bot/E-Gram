import { createContext, useContext } from "react";

export interface PwaContextValue {
  isOnline: boolean;
  isStandalone: boolean;
  isIos: boolean;
  canPromptInstall: boolean;
  installGuidanceOpen: boolean;
  setInstallGuidanceOpen: (open: boolean) => void;
  promptInstall: () => Promise<"accepted" | "dismissed" | "guidance">;
  needRefresh: boolean;
  dismissUpdate: () => void;
  applyUpdate: () => Promise<void>;
  lastSyncAt: string | null;
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (dirty: boolean) => void;
}

export const PwaContext = createContext<PwaContextValue>({
  isOnline: true,
  isStandalone: false,
  isIos: false,
  canPromptInstall: false,
  installGuidanceOpen: false,
  setInstallGuidanceOpen: () => {},
  promptInstall: async () => "guidance",
  needRefresh: false,
  dismissUpdate: () => {},
  applyUpdate: async () => {},
  lastSyncAt: null,
  hasUnsavedChanges: false,
  setHasUnsavedChanges: () => {},
});

export function usePwa() {
  return useContext(PwaContext);
}
