import { createContext, useContext } from "react";

export interface DemoModeContextValue {
  demoMode: boolean;
  toggleDemoMode: () => void;
}

export const DemoModeContext = createContext<DemoModeContextValue>({
  demoMode: true,
  toggleDemoMode: () => {},
});

export function useDemoMode() {
  return useContext(DemoModeContext);
}
