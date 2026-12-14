import { useState, type ReactNode } from "react";
import { DemoModeContext } from "./demoMode";

const DEMO_STORAGE_KEY = "egram_demo_mode";

export function DemoModeProvider({ children }: { children: ReactNode }) {
  const defaultDemo = (import.meta.env.VITE_DEMO_BANNER ?? "true") === "true";
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved === "true" || saved === "false") {
        return saved === "true";
      }
    } catch {
      // Ignore storage access errors.
    }
    return defaultDemo;
  });

  const toggleDemoMode = () => {
    setDemoMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DEMO_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors.
      }
      if (!next) {
        if (typeof caches !== "undefined") {
          void caches.delete("egram-public-demo-cache");
        }
        if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
          navigator.serviceWorker.controller?.postMessage({
            type: "PURGE_DEMO_CACHE",
          });
        }
      }
      return next;
    });
  };

  return (
    <DemoModeContext.Provider value={{ demoMode, toggleDemoMode }}>
      {children}
    </DemoModeContext.Provider>
  );
}
