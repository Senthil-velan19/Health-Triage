"use client";

import React, { useState, useRef, useEffect } from "react";
import { Wifi, WifiOff, Globe, ChevronDown, Menu } from "lucide-react";
import { useTranslation, LOCALE_OPTIONS } from "@/lib/i18n";
import { useSettings } from "@/lib/settingsStore";

interface TopStatusBarProps {
  leftContent?: React.ReactNode;
  onOpenMobileMenu: () => void;
  browserOnline: boolean;
  isAutoSyncing?: boolean;
}

export function TopStatusBar({
  leftContent,
  onOpenMobileMenu,
  browserOnline,
  isAutoSyncing = false,
}: TopStatusBarProps) {
  const { locale, setLocale, t } = useTranslation();
  const { settings, updateSetting } = useSettings();
  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const currentLangLabel =
    LOCALE_OPTIONS.find((l) => l.code === locale)?.label || "English";

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 mb-6 relative z-20">
      {/* Left Header (Mobile Menu Button + Page Title/Subtitle) */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shadow-xs"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        {leftContent}
      </div>

      {/* Right Global Pills: Offline Mode + Language Dropdown */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Connectivity / Offline Mode Pill */}
        {(() => {
          const isConnected = browserOnline && settings.gsmEnabled;
          return (
            <button
              onClick={() => updateSetting("gsmEnabled", !settings.gsmEnabled)}
              title={
                !browserOnline
                  ? "Device is offline — pending triage packets will auto-sync as soon as network returns"
                  : settings.gsmEnabled
                  ? "On-device Offline AI active & GSM connected — auto-sync enabled (click to simulate GSM blackout)"
                  : "GSM link paused — click to reconnect and auto-sync pending packets"
              }
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold transition-all shadow-[0_2px_10px_rgba(15,23,42,0.05)] cursor-pointer ${
                isConnected
                  ? "bg-[#d4f4e4] text-[#096b50] hover:bg-[#c5eed9] dark:bg-emerald-950/80 dark:text-emerald-300 dark:border dark:border-emerald-800/60"
                  : "bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border dark:border-amber-800/60"
              }`}
            >
              {isConnected ? (
                <Wifi
                  className={`w-4 h-4 text-[#0b8161] dark:text-emerald-400 ${
                    isAutoSyncing ? "animate-pulse" : ""
                  }`}
                />
              ) : (
                <WifiOff className="w-4 h-4 text-[#b45309] dark:text-amber-400" />
              )}
              <span>
                {!browserOnline
                  ? "No Network"
                  : isAutoSyncing
                  ? "Auto-Syncing..."
                  : t("offlineMode")}
              </span>
            </button>
          );
        })()}

        {/* Language Dropdown Pill */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setLangOpen((o) => !o)}
            className="flex items-center gap-2.5 bg-white dark:bg-[#0e1f30] text-[#172b40] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 px-4 py-2 rounded-full text-[13px] font-semibold shadow-[0_2px_10px_rgba(15,23,42,0.05)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <Globe className="w-4 h-4 text-[#2c435a] dark:text-slate-300" />
            <span>{currentLangLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                langOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {langOpen && (
            <div className="absolute right-0 mt-2 w-40 rounded-2xl bg-white dark:bg-[#0e1f30] border border-slate-200/90 dark:border-slate-700 shadow-xl py-1.5 z-50">
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => {
                    setLocale(opt.code);
                    setLangOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-[13px] font-medium flex items-center justify-between transition ${
                    locale === opt.code
                      ? "bg-[#e3f6f2] dark:bg-teal-900/40 text-[#0c7a74] dark:text-teal-300 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  }`}
                >
                  <span>{opt.label}</span>
                  {locale === opt.code && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0d8a80]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
