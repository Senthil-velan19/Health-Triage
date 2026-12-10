"use client";

import React from "react";
import {
  Activity,
  PlusSquare,
  ArrowRight,
  FileText,
  Laptop,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";

interface HomeViewProps {
  onStartNewTriage: () => void;
  onViewHistory: () => void;
}

export function HomeView({
  onStartNewTriage,
  onViewHistory,
}: HomeViewProps) {
  const { t } = useTranslation();

  return (
    <div className="max-w-[1060px] mx-auto pt-4 lg:pt-8 pb-8 flex flex-col justify-between min-h-[calc(100vh-140px)]">
      {/* Main Hero 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center my-auto py-4">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 flex flex-col items-start">
          {/* AI-Powered Triage Pill Badge */}
          <div className="inline-flex items-center gap-2 bg-white/95 dark:bg-[#0e1f30] border border-slate-200/80 dark:border-slate-700/80 px-4 py-1.5 rounded-full shadow-[0_3px_14px_rgba(15,23,42,0.05)] mb-6">
            <Activity className="w-4 h-4 text-[#0d8a7e] dark:text-teal-400" />
            <span className="text-[13px] font-semibold text-[#1b334b] dark:text-slate-200">
              {t("heroBadge")}
            </span>
          </div>

          {/* Two-Tone EdgeTriage Title */}
          <h1 className="text-5xl sm:text-[56px] font-extrabold tracking-tight leading-[1.06] mb-5">
            <span className="text-[#0c2035] dark:text-white">Edge</span>
            <span className="text-[#0e867c] dark:text-teal-400">Triage</span>
          </h1>

          {/* Subtitle Description */}
          <p className="text-[16.5px] leading-[1.6] text-[#354c63] dark:text-slate-300 max-w-[445px] mb-9 font-normal">
            {t("heroDesc")}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={onStartNewTriage}
              className="inline-flex items-center gap-3 bg-gradient-to-r from-[#0e8b80] to-[#0a6f68] hover:from-[#0f988c] hover:to-[#0c7e76] text-white font-semibold text-[15px] px-6 py-3.5 rounded-xl shadow-[0_10px_24px_rgba(13,138,126,0.3)] hover:shadow-[0_12px_28px_rgba(13,138,126,0.4)] transition-all cursor-pointer"
            >
              <PlusSquare className="w-[18px] h-[18px]" />
              <span>{t("startNewTriage")}</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>

            <button
              onClick={onViewHistory}
              className="inline-flex items-center gap-2.5 bg-white dark:bg-[#0f2234] hover:bg-slate-50 dark:hover:bg-[#152c42] text-[#142a40] dark:text-slate-100 border border-slate-200/90 dark:border-slate-700 font-semibold text-[15px] px-6 py-3.5 rounded-xl shadow-[0_6px_18px_rgba(15,23,42,0.06)] transition-all cursor-pointer"
            >
              <FileText className="w-[18px] h-[18px] text-[#1f3b54] dark:text-teal-300" />
              <span>{t("viewHistory")}</span>
            </button>
          </div>
        </div>

        {/* Right Hero Stylized Skewed Chest X-Ray Showcase */}
        <div className="lg:col-span-6 flex items-center justify-center lg:justify-end">
          <div className="relative w-full max-w-[440px] py-4 px-5">
            {/* Soft Mint/Aqua Layered Offset Shapes Behind Card */}
            <div
              className="absolute inset-x-6 inset-y-2 rounded-[28px] bg-[#b5ece4]/70 dark:bg-teal-900/40 -translate-x-5 translate-y-2 -skew-x-6 pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-4 inset-y-0 rounded-[28px] bg-gradient-to-br from-[#7fdcd0]/80 via-[#9de7dd]/70 to-[#78d7ca]/80 dark:from-teal-700/40 dark:to-cyan-900/40 -skew-x-6 translate-x-1 translate-y-3 shadow-[0_22px_50px_rgba(14,138,126,0.18)] pointer-events-none"
              aria-hidden="true"
            />

            {/* Main White-Framed Skewed X-Ray Image Card */}
            <div className="relative rounded-[26px] bg-white dark:bg-[#0d2233] p-2.5 shadow-[0_20px_50px_rgba(11,28,44,0.16)] -skew-x-6 overflow-hidden border border-white/90 dark:border-teal-800/60">
              <div className="rounded-[20px] overflow-hidden bg-black aspect-[4/3]">
                <img
                  src="/samples/xray-normal.jpg"
                  alt="Chest X-Ray preview"
                  className="w-full h-full object-cover skew-x-6 scale-110"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3 Feature Highlight Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-10 mt-6">
        {/* Works Offline */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#ccf2ea] dark:bg-teal-950/80 border border-[#b5e9de]/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5 text-[#0e7e73] dark:text-teal-300" />
          </div>
          <div>
            <div className="text-[15px] font-bold text-[#0f2238] dark:text-white leading-snug">
              {t("featOfflineTitle")}
            </div>
            <div className="text-[13px] text-[#4b6279] dark:text-slate-400">
              {t("featOfflineSub")}
            </div>
          </div>
        </div>

        {/* Low Bandwidth */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#ccf2ea] dark:bg-teal-950/80 border border-[#b5e9de]/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5 text-[#0e7e73] dark:text-teal-300" />
          </div>
          <div>
            <div className="text-[15px] font-bold text-[#0f2238] dark:text-white leading-snug">
              {t("featLowBwTitle")}
            </div>
            <div className="text-[13px] text-[#4b6279] dark:text-slate-400">
              {t("featLowBwSub")}
            </div>
          </div>
        </div>

        {/* Secure & Reliable */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#d6eafb] dark:bg-sky-950/80 border border-[#bdddf8]/70 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#1965a3] dark:text-sky-300" />
          </div>
          <div>
            <div className="text-[15px] font-bold text-[#0f2238] dark:text-white leading-snug">
              {t("featSecureTitle")}
            </div>
            <div className="text-[13px] text-[#4b6279] dark:text-slate-400">
              {t("featSecureSub")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
