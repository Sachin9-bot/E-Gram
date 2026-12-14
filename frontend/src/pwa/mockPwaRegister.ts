export interface RegisterSWOptions {
  immediate?: boolean;
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
  onRegisteredSW?: (swUrl: string, registration?: ServiceWorkerRegistration) => void;
  onRegisterError?: (error: unknown) => void;
}

export function registerSW(options?: RegisterSWOptions) {
  void options;
  return async (reloadPage?: boolean) => {
    void reloadPage;
  };
}
