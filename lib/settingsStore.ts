"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type StorageLimit = "500 MB" | "1 GB" | "2 GB" | "5 GB";
export type AutoDeleteWindow =
  | "After 7 Days"
  | "After 30 Days"
  | "After 90 Days"
  | "Never";
export type InferenceEngineMode = "onnx" | "simulation";

export interface AppSettings {
  theme: ThemeMode;
  voiceAlertsEnabled: boolean;
  gsmEnabled: boolean;
  autoSyncEnabled: boolean;
  localStorageLimit: StorageLimit;
  autoDeleteSynced: AutoDeleteWindow;
  dataIntegritySha256: boolean;
  patientDataEncryption: boolean;
  inferenceEngine: InferenceEngineMode;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  voiceAlertsEnabled: true,
  gsmEnabled: true,
  autoSyncEnabled: true,
  localStorageLimit: "1 GB",
  autoDeleteSynced: "After 30 Days",
  dataIntegritySha256: true,
  patientDataEncryption: true,
  inferenceEngine: "onnx",
};

const STORAGE_KEY = "edgetriage_settings_v1";

interface SettingsContextValue {
  settings: AppSettings;
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(
  undefined
);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [settings, hydrated]);

  const updateSetting = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const resetSettings = () => setSettings(DEFAULT_SETTINGS);

  return React.createElement(
    SettingsContext.Provider,
    { value: { settings, updateSetting, resetSettings } },
    children
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return ctx;
}
