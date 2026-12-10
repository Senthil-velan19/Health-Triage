"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Download, HardDrive, Loader2, CheckCircle2 } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface CacheStatus {
  modelCached: boolean;
  wasmCount: number;
  shellCount: number;
  mlCount: number;
}

export function PwaManager() {
  const [swState, setSwState] = useState<
    "checking" | "caching" | "ready" | "unsupported"
  >("checking");
  const [cacheStatus, setCacheStatus] = useState<CacheStatus | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const queryCacheStatus = useCallback(async (worker: ServiceWorker | null) => {
    if (!worker) return;
    try {
      const status = await new Promise<CacheStatus>((resolve, reject) => {
        const channel = new MessageChannel();
        const timeout = setTimeout(
          () => reject(new Error("SW status timeout")),
          4000
        );
        channel.port1.onmessage = (event) => {
          clearTimeout(timeout);
          resolve(event.data as CacheStatus);
        };
        worker.postMessage({ type: "GET_CACHE_STATUS" }, [channel.port2]);
      });
      setCacheStatus(status);
      setSwState(status.modelCached ? "ready" : "caching");
    } catch {
      // Ignore transient SW message errors during activation
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detect if already running as an installed standalone PWA
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(standalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    if (!("serviceWorker" in navigator)) {
      setSwState("unsupported");
      return () => {
        window.removeEventListener(
          "beforeinstallprompt",
          handleBeforeInstallPrompt
        );
        window.removeEventListener("appinstalled", handleAppInstalled);
      };
    }

    let cancelled = false;

    const registerSw = async () => {
      try {
        setSwState("caching");
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        const readyReg = await navigator.serviceWorker.ready;
        if (cancelled) return;

        const activeWorker =
          readyReg.active || registration.active || navigator.serviceWorker.controller;
        await queryCacheStatus(activeWorker);

        // Refresh cache status after a short delay in case ONNX/WASM just finished caching
        setTimeout(() => {
          if (!cancelled) {
            queryCacheStatus(
              navigator.serviceWorker.controller || readyReg.active
            );
          }
        }, 2500);
      } catch (err) {
        console.warn("PWA Service Worker registration failed:", err);
        if (!cancelled) setSwState("unsupported");
      }
    };

    registerSw();

    return () => {
      cancelled = true;
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [queryCacheStatus]);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setInstallPrompt(null);
  };

  const handleRefreshCache = async () => {
    if (!("serviceWorker" in navigator)) return;
    const readyReg = await navigator.serviceWorker.ready;
    const worker = navigator.serviceWorker.controller || readyReg.active;
    if (!worker) return;

    setSwState("caching");
    try {
      const status = await new Promise<CacheStatus>((resolve, reject) => {
        const channel = new MessageChannel();
        const timeout = setTimeout(() => reject(new Error("timeout")), 15000);
        channel.port1.onmessage = (event) => {
          clearTimeout(timeout);
          resolve(event.data as CacheStatus);
        };
        worker.postMessage({ type: "WARM_ML_CACHE" }, [channel.port2]);
      });
      setCacheStatus(status);
      setSwState(status.modelCached ? "ready" : "caching");
    } catch {
      await queryCacheStatus(worker);
    }
  };

  const cacheTooltip = cacheStatus
    ? `Offline PWA Cache: ONNX Model ${
        cacheStatus.modelCached ? "Cached" : "Pending"
      } • ${cacheStatus.shellCount} shell assets • ${
        cacheStatus.wasmCount
      } WASM files (click to verify/warm)`
    : "Preparing offline PWA cache (App Shell + ONNX Model)";

  return (
    <div className="flex items-center gap-2">
      {/* Offline Cache Readiness Pill */}
      {swState !== "unsupported" && (
        <button
          onClick={handleRefreshCache}
          title={cacheTooltip}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-200 ${
            swState === "ready"
              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20"
              : "bg-amber-500/10 border-amber-500/25 text-amber-300 hover:bg-amber-500/20"
          }`}
        >
          {swState === "ready" ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>PWA Offline Ready</span>
            </>
          ) : (
            <>
              <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
              <span>Caching AI...</span>
            </>
          )}
        </button>
      )}

      {/* Install PWA Button (shown when browser fires beforeinstallprompt) */}
      {installPrompt && !isInstalled && (
        <button
          onClick={handleInstallClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-all shadow-[0_2px_10px_rgba(16,185,129,0.3)]"
          title="Install EdgeTriage as a standalone offline app"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>
      )}

      {/* Standalone Installed Indicator */}
      {isInstalled && (
        <span
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900/60 border border-slate-800 text-slate-300"
          title="Running as installed standalone PWA"
        >
          <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
          <span>App Mode</span>
        </span>
      )}
    </div>
  );
}
