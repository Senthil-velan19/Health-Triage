"use client";

import React, { useState } from "react";
import {
  SlidersHorizontal,
  Globe,
  Monitor,
  Sun,
  Moon,
  Wifi,
  Radio,
  Database,
  Trash2,
  ShieldCheck,
  Lock,
  Cpu,
  Layers,
  Info,
  ChevronDown,
  Check,
  X,
  Download,
  RefreshCw,
  Volume2,
} from "lucide-react";
import { useTranslation, LOCALE_OPTIONS, Locale } from "@/lib/i18n";
import {
  useSettings,
  StorageLimit,
  AutoDeleteWindow,
  InferenceEngineMode,
} from "@/lib/settingsStore";
import { PwaCacheStatus } from "@/lib/usePwaStatus";

interface SettingsViewProps {
  pwaStatus: {
    swReady: boolean;
    cacheStatus: PwaCacheStatus | null;
    canInstall: boolean;
    isInstalled: boolean;
    warmCache: () => Promise<void>;
    triggerInstall: () => Promise<void>;
  };
  onRunAutoDeletePrune: (windowVal: AutoDeleteWindow) => void;
}

function TealSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
        checked ? "bg-[#0d8a80]" : "bg-slate-300 dark:bg-slate-700"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function SettingsView({
  pwaStatus,
  onRunAutoDeletePrune,
}: SettingsViewProps) {
  const { locale, setLocale, t } = useTranslation();
  const { settings, updateSetting } = useSettings();
  const [sysInfoOpen, setSysInfoOpen] = useState(false);
  const [warming, setWarming] = useState(false);

  const handleWarmCache = async () => {
    setWarming(true);
    await pwaStatus.warmCache();
    setWarming(false);
  };

  return (
    <div className="max-w-[1060px] mx-auto pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. General Card */}
        <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 space-y-5">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("general")}
            </h2>
          </div>

          <div className="space-y-4">
            {/* Language Row */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Globe className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Language</span>
              </div>
              <div className="relative w-44">
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as Locale)}
                  className="w-full appearance-none bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl px-3.5 py-2 pr-9 text-[13.5px] font-semibold text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] cursor-pointer"
                >
                  {LOCALE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Theme Row */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Monitor className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Theme</span>
              </div>
              <div className="inline-flex rounded-xl border border-[#dce7f2] dark:border-slate-700 bg-[#f6fafe] dark:bg-[#091522] p-0.5">
                <button
                  type="button"
                  onClick={() => updateSetting("theme", "light")}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] text-[13px] font-semibold transition cursor-pointer ${
                    settings.theme === "light"
                      ? "bg-[#d6f3ea] text-[#0c6858] shadow-xs"
                      : "text-[#415970] dark:text-slate-400 hover:text-[#0f2238] dark:hover:text-white"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting("theme", "dark")}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] text-[13px] font-semibold transition cursor-pointer ${
                    settings.theme === "dark"
                      ? "bg-[#0d8a80] text-white shadow-xs"
                      : "text-[#415970] dark:text-slate-400 hover:text-[#0f2238] dark:hover:text-white"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            {/* Voice Alerts Row */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Volume2 className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Voice Alerts</span>
              </div>
              <TealSwitch
                checked={settings.voiceAlertsEnabled}
                onChange={(val) => updateSetting("voiceAlertsEnabled", val)}
                label="Toggle Voice Alerts"
              />
            </div>
          </div>
        </div>

        {/* 2. Connectivity Card */}
        <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 space-y-5">
          <div className="flex items-center gap-2.5">
            <Wifi className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("connectivity")}
            </h2>
          </div>

          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Radio className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[14px] font-bold text-[#0f2238] dark:text-white">
                    GSM / Internet
                  </div>
                  <div className="text-[12.5px] text-[#526a82] dark:text-slate-400 mt-0.5">
                    Used to send triage results to the central server.
                  </div>
                </div>
              </div>

              <TealSwitch
                checked={settings.gsmEnabled}
                onChange={(val) => updateSetting("gsmEnabled", val)}
                label="Toggle GSM / Internet"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <RefreshCw className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[14px] font-bold text-[#0f2238] dark:text-white">
                    Auto-Sync When Online
                  </div>
                  <div className="text-[12.5px] text-[#526a82] dark:text-slate-400 mt-0.5">
                    Automatically transmit queued packets when network is available.
                  </div>
                </div>
              </div>

              <TealSwitch
                checked={settings.autoSyncEnabled}
                onChange={(val) => updateSetting("autoSyncEnabled", val)}
                label="Toggle Auto-Sync When Online"
              />
            </div>
          </div>
        </div>

        {/* 3. Offline Storage Card */}
        <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 space-y-5">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("offlineStorage")}
            </h2>
          </div>

          <div className="space-y-4">
            {/* Local Storage Limit */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Database className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Local Storage Limit</span>
              </div>
              <div className="relative w-44">
                <select
                  value={settings.localStorageLimit}
                  onChange={(e) =>
                    updateSetting(
                      "localStorageLimit",
                      e.target.value as StorageLimit
                    )
                  }
                  className="w-full appearance-none bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl px-3.5 py-2 pr-9 text-[13.5px] font-semibold text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] cursor-pointer"
                >
                  <option value="500 MB">500 MB</option>
                  <option value="1 GB">1 GB</option>
                  <option value="2 GB">2 GB</option>
                  <option value="5 GB">5 GB</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Auto Delete (Synced Data) */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Trash2 className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Auto Delete (Synced Data)</span>
              </div>
              <div className="relative w-44">
                <select
                  value={settings.autoDeleteSynced}
                  onChange={(e) => {
                    const val = e.target.value as AutoDeleteWindow;
                    updateSetting("autoDeleteSynced", val);
                    onRunAutoDeletePrune(val);
                  }}
                  className="w-full appearance-none bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl px-3.5 py-2 pr-9 text-[13.5px] font-semibold text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] cursor-pointer"
                >
                  <option value="After 7 Days">After 7 Days</option>
                  <option value="After 30 Days">After 30 Days</option>
                  <option value="After 90 Days">After 90 Days</option>
                  <option value="Never">Never</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Security Card */}
        <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("security")}
            </h2>
          </div>

          <div className="space-y-4">
            {/* Data Integrity */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[14px] font-bold text-[#0f2238] dark:text-white">
                    Data Integrity
                  </div>
                  <div className="text-[12.5px] text-[#526a82] dark:text-slate-400 mt-0.5">
                    Enable tamper-proof verification (SHA-256).
                  </div>
                </div>
              </div>
              <TealSwitch
                checked={settings.dataIntegritySha256}
                onChange={(val) => updateSetting("dataIntegritySha256", val)}
                label="Toggle SHA-256 Data Integrity"
              />
            </div>

            {/* Patient Data Encryption */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[14px] font-bold text-[#0f2238] dark:text-white">
                    Patient Data Encryption
                  </div>
                  <div className="text-[12.5px] text-[#526a82] dark:text-slate-400 mt-0.5">
                    Encrypt stored data on this device.
                  </div>
                </div>
              </div>
              <TealSwitch
                checked={settings.patientDataEncryption}
                onChange={(val) => updateSetting("patientDataEncryption", val)}
                label="Toggle Patient Data Encryption"
              />
            </div>
          </div>
        </div>

        {/* 5. AI Model Card */}
        <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 space-y-5">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("aiModel")}
            </h2>
          </div>

          <div className="space-y-4">
            {/* Model Status */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Layers className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Model Status</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-bold bg-[#daf6ea] text-[#0c7a56] dark:bg-emerald-950/70 dark:text-emerald-300">
                <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                <span>Loaded (5.6 MB)</span>
              </span>
            </div>

            {/* Inference Engine */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[14px] font-medium text-[#1b3148] dark:text-slate-200">
                <Cpu className="w-[18px] h-[18px] text-[#35506b] dark:text-slate-400" />
                <span>Inference Engine</span>
              </div>
              <div className="relative w-44">
                <select
                  value={settings.inferenceEngine}
                  onChange={(e) =>
                    updateSetting(
                      "inferenceEngine",
                      e.target.value as InferenceEngineMode
                    )
                  }
                  className="w-full appearance-none bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl px-3.5 py-2 pr-9 text-[13.5px] font-semibold text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] cursor-pointer"
                >
                  <option value="onnx">ONNX (Local)</option>
                  <option value="simulation">Simulation</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* 6. About Card */}
        <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 flex flex-col justify-between space-y-5">
          <div className="flex items-center gap-2.5">
            <Info className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("about")}
            </h2>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[15.5px] font-bold text-[#0f2238] dark:text-white">
                EdgeTriage v1.0.0
              </div>
              <div className="text-[13px] text-[#526a82] dark:text-slate-400 mt-0.5">
                Offline AI Medical Triage System
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSysInfoOpen(true)}
              className="inline-flex items-center gap-2 bg-white dark:bg-[#091522] hover:bg-slate-50 dark:hover:bg-slate-800 border border-[#cfdce9] dark:border-slate-700 text-[#152b42] dark:text-slate-100 font-semibold text-[13.5px] px-4 py-2.5 rounded-xl shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition cursor-pointer"
            >
              <Info className="w-4 h-4 text-[#1e3a56] dark:text-teal-300" />
              <span>System Info</span>
            </button>
          </div>
        </div>
      </div>

      {/* System Info & PWA Cache Modal */}
      {sysInfoOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSysInfoOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-[#0d8a80]" />
                <h3 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
                  System &amp; Offline PWA Info
                </h3>
              </div>
              <button
                onClick={() => setSysInfoOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-[13.5px]">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Version
                </span>
                <span className="font-semibold text-[#0f2238] dark:text-white">
                  EdgeTriage v1.0.0
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  PWA Service Worker
                </span>
                <span className="font-semibold text-[#0d8a80]">
                  {pwaStatus.swReady ? "Active (Offline Ready)" : "Registering..."}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  ONNX Model Cache
                </span>
                <span className="font-semibold text-[#0f2238] dark:text-white">
                  {pwaStatus.cacheStatus?.modelCached
                    ? "Cached (5.6 MB MobileViT INT8)"
                    : "Pending cache"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Cached Offline Assets
                </span>
                <span className="font-semibold text-[#0f2238] dark:text-white">
                  {pwaStatus.cacheStatus
                    ? `${pwaStatus.cacheStatus.shellCount} shell • ${pwaStatus.cacheStatus.wasmCount} WASM`
                    : "Checking..."}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500 dark:text-slate-400">
                  SMS Payload Protocol
                </span>
                <span className="font-mono text-xs font-semibold text-[#0d8a80]">
                  TRG v1 (&lt;140B + SHA-256)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleWarmCache}
                disabled={warming}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#edf5fc] dark:bg-slate-800 hover:bg-[#e1effa] text-[#0f2238] dark:text-slate-100 font-semibold text-[13px] px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 text-[#0d8a80] ${
                    warming ? "animate-spin" : ""
                  }`}
                />
                <span>{warming ? "Verifying..." : "Verify Offline Cache"}</span>
              </button>

              {pwaStatus.canInstall && (
                <button
                  type="button"
                  onClick={() => pwaStatus.triggerInstall()}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0d8a80] hover:bg-[#0b7970] text-white font-semibold text-[13px] px-4 py-2.5 rounded-xl transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Install PWA</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
