import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { registerSW } from "virtual:pwa-register";
import { PwaContext } from "./context";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const LAST_SYNC_STORAGE_KEY = "egram_last_sync_at";
export const SYNC_EVENT_NAME = "egram:public-sync";

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const mq = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  return Boolean(mq || nav.standalone);
}

function detectIos(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isAppleMobile = /iphone|ipad|ipod/i.test(ua);
  const isIpadOs =
    ua.includes("Mac") && "ontouchend" in document;
  return isAppleMobile || isIpadOs;
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [isStandalone, setIsStandalone] = useState<boolean>(detectStandalone);
  const [isIos] = useState<boolean>(detectIos);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installGuidanceOpen, setInstallGuidanceOpen] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(LAST_SYNC_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(
    null,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setInstallGuidanceOpen(false);
    };

    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail) {
        setLastSyncAt(detail);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener(SYNC_EVENT_NAME, handleSync);

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
    const handleDisplayChange = () => setIsStandalone(detectStandalone());
    mediaQuery?.addEventListener?.("change", handleDisplayChange);

    if ("serviceWorker" in navigator) {
      try {
        const updateSW = registerSW({
          immediate: true,
          onNeedRefresh() {
            setNeedRefresh(true);
          },
        });
        updateSwRef.current = updateSW;
      } catch {
        // Ignore registration errors in unsupported environments.
      }
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener(SYNC_EVENT_NAME, handleSync);
      mediaQuery?.removeEventListener?.("change", handleDisplayChange);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "guidance"
  > => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return outcome;
    }
    setInstallGuidanceOpen(true);
    return "guidance";
  }, [deferredPrompt]);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  const applyUpdate = useCallback(async () => {
    if (hasUnsavedChanges) {
      const proceed = window.confirm(
        "You have unsaved form changes. Updating now will reload the page and discard unsaved edits. Continue?",
      );
      if (!proceed) return;
    }
    if (updateSwRef.current) {
      await updateSwRef.current(true);
    } else {
      window.location.reload();
    }
  }, [hasUnsavedChanges]);

  return (
    <PwaContext.Provider
      value={{
        isOnline,
        isStandalone,
        isIos,
        canPromptInstall: Boolean(deferredPrompt),
        installGuidanceOpen,
        setInstallGuidanceOpen,
        promptInstall,
        needRefresh,
        dismissUpdate,
        applyUpdate,
        lastSyncAt,
        hasUnsavedChanges,
        setHasUnsavedChanges,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}
