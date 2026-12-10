"use client";

import { useEffect, useState, useCallback } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface PwaCacheStatus {
  modelCached: boolean;
  wasmCount: number;
  shellCount: number;
  mlCount: number;
}

export function usePwaStatus() {
  const [swReady, setSwReady] = useState(false);
  const [cacheStatus, setCacheStatus] = useState<PwaCacheStatus | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const queryStatus = useCallback(async (worker: ServiceWorker | null) => {
    if (!worker) return;
    try {
      const status = await new Promise<PwaCacheStatus>((resolve, reject) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => reject(new Error("timeout")), 3500);
        channel.port1.onmessage = (e) => {
          clearTimeout(timer);
          resolve(e.data as PwaCacheStatus);
        };
        worker.postMessage({ type: "GET_CACHE_STATUS" }, [channel.port2]);
      });
      setCacheStatus(status);
      setSwReady(true);
    } catch {
      // ignore transient SW startup errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    let cancelled = false;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          reg.update().catch(() => {});
          return navigator.serviceWorker.ready;
        })
        .then((reg) => {
          if (cancelled) return;
          const worker = navigator.serviceWorker.controller || reg.active;
          queryStatus(worker);
          setTimeout(() => {
            if (!cancelled) {
              queryStatus(navigator.serviceWorker.controller || reg.active);
            }
          }, 2500);
        })
        .catch(() => {
          // SW unavailable
        });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [queryStatus]);

  const warmCache = useCallback(async () => {
    if (!("serviceWorker" in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    const worker = navigator.serviceWorker.controller || reg.active;
    if (!worker) return;
    try {
      const status = await new Promise<PwaCacheStatus>((resolve, reject) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => reject(new Error("timeout")), 15000);
        channel.port1.onmessage = (e) => {
          clearTimeout(timer);
          resolve(e.data as PwaCacheStatus);
        };
        worker.postMessage({ type: "WARM_ML_CACHE" }, [channel.port2]);
      });
      setCacheStatus(status);
      setSwReady(true);
    } catch {
      await queryStatus(worker);
    }
  }, [queryStatus]);

  const triggerInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setInstallPrompt(null);
  }, [installPrompt]);

  return {
    swReady,
    cacheStatus,
    canInstall: Boolean(installPrompt) && !isInstalled,
    isInstalled,
    warmCache,
    triggerInstall,
  };
}
