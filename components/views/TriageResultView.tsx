"use client";

import React, { useState, useEffect } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  RotateCw,
  ClipboardList,
  Info,
  ArrowLeft,
  Save,
  X,
  Check,
  Volume2,
  VolumeX,
} from "lucide-react";
import { LungsIcon } from "@/components/MedicalIcons";
import { TriageRecord } from "@/lib/triageStore";
import { useTranslation } from "@/lib/i18n";
import {
  speakTriageDiagnosis,
  stopVoiceAlert,
  subscribeSpeakingState,
} from "@/lib/voiceAlert";

interface TriageResultViewProps {
  record: TriageRecord;
  isAlreadySaved: boolean;
  onAnalyzeAnother: () => void;
  onSaveAndQueue: () => void;
}

export function TriageResultView({
  record,
  isAlreadySaved,
  onAnalyzeAnother,
  onSaveAndQueue,
}: TriageResultViewProps) {
  const { locale, t } = useTranslation();
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return subscribeSpeakingState(setIsSpeaking);
  }, []);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopVoiceAlert();
      return;
    }
    speakTriageDiagnosis(record.label, record.confidence, locale);
  };

  const isPneumonia = record.label === "Pneumonia";
  const confidencePct = Math.round(record.confidence * 100);

  const handleZoomIn = () => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)));
  const handleZoomOut = () => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)));
  const handleRotate = () => setRotation((r) => (r + 90) % 360);

  const renderXrayViewport = (large = false) => (
    <div
      className={`relative w-full bg-black rounded-2xl overflow-hidden select-none flex items-center justify-center ${
        large ? "max-w-[820px] aspect-[4/3]" : "aspect-[4/3]"
      }`}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `scale(${zoom}) rotate(${rotation}deg)`,
        }}
      >
        <img
          src={record.imageDataUrl}
          alt={`Chest X-Ray for ${record.patientId}`}
          className="w-full h-full object-cover"
        />

        {/* Red Bounding Box Overlay for Pneumonia Consolidation */}
        {isPneumonia && record.boundingBox && (
          <div
            className="absolute border-[3px] border-[#dc2626] shadow-[0_0_16px_rgba(220,38,38,0.45)] pointer-events-none"
            style={{
              top: `${record.boundingBox.ymin}%`,
              left: `${record.boundingBox.xmin}%`,
              width: `${Math.max(12, record.boundingBox.xmax - record.boundingBox.xmin)}%`,
              height: `${Math.max(12, record.boundingBox.ymax - record.boundingBox.ymin)}%`,
            }}
          />
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-[1060px] mx-auto space-y-7 pb-8">
      {/* Main White Result Container Card */}
      <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_10px_32px_rgba(15,23,42,0.06)] border border-white dark:border-slate-800/90">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: X-Ray Image + Bounding Box + Viewer Toolbar */}
          <div className="lg:col-span-6 flex flex-col items-center">
            {renderXrayViewport(false)}

            {/* Centered Viewer Controls Pill Bar */}
            <div className="mt-4 inline-flex items-center gap-1 bg-white dark:bg-[#091522] border border-[#dce6f0] dark:border-slate-700 rounded-xl px-2 py-1.5 shadow-[0_3px_12px_rgba(15,23,42,0.05)]">
              <button
                type="button"
                onClick={handleZoomIn}
                title="Zoom In"
                className="p-2 rounded-lg text-[#1c324a] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <ZoomIn className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
                title="Zoom Out"
                className="p-2 rounded-lg text-[#1c324a] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <ZoomOut className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(true)}
                title="Fullscreen View"
                className="p-2 rounded-lg text-[#1c324a] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Maximize className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={handleRotate}
                title="Rotate 90°"
                className="p-2 rounded-lg text-[#1c324a] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <RotateCw className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>

          {/* Right Column: Diagnosis Banner + Findings + Recommendation */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* 1. Diagnosis Card */}
            <div
              className={`rounded-2xl p-5 flex items-center justify-between gap-4 border ${
                isPneumonia
                  ? "bg-[#fff1f2] border-[#ffe0e3] dark:bg-rose-950/35 dark:border-rose-900/60"
                  : "bg-[#ecfdf5] border-[#d1fae5] dark:bg-emerald-950/35 dark:border-emerald-900/60"
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={
                    isPneumonia
                      ? "text-[#cf2335] dark:text-rose-400"
                      : "text-[#0e8a64] dark:text-emerald-400"
                  }
                >
                  <LungsIcon className="w-12 h-12" strokeWidth={1.7} />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#1e334a] dark:text-slate-300">
                    {t("diagnosis")}
                  </div>
                  <div
                    className={`text-[30px] font-extrabold tracking-tight leading-tight ${
                      isPneumonia
                        ? "text-[#c81e2f] dark:text-rose-400"
                        : "text-[#0d7d5b] dark:text-emerald-400"
                    }`}
                  >
                    {record.label}
                  </div>
                </div>
              </div>

              {/* Confidence Pill Box + Voice Replay */}
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  title={
                    isSpeaking
                      ? "Stop voice announcement"
                      : "Play voice diagnosis announcement"
                  }
                  className={`p-2.5 rounded-xl border transition cursor-pointer ${
                    isPneumonia
                      ? "bg-white/80 dark:bg-rose-950/60 border-[#f8c7cd] dark:border-rose-800/70 text-[#c81e2f] dark:text-rose-300 hover:bg-white"
                      : "bg-white/80 dark:bg-emerald-950/60 border-[#b8ecd7] dark:border-emerald-800/70 text-[#0b7252] dark:text-emerald-300 hover:bg-white"
                  }`}
                  aria-label="Play voice diagnosis"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-4 h-4 animate-pulse" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>

                <div
                  className={`rounded-xl px-4 py-2.5 text-center ${
                    isPneumonia
                      ? "bg-[#ffe1e4] dark:bg-rose-900/50"
                      : "bg-[#d2f5e6] dark:bg-emerald-900/50"
                  }`}
                >
                  <div
                    className={`text-[11.5px] font-semibold ${
                      isPneumonia
                        ? "text-[#9f1d2c] dark:text-rose-300"
                        : "text-[#0c684b] dark:text-emerald-300"
                    }`}
                  >
                    {t("confidence")}
                  </div>
                  <div
                    className={`text-[24px] font-extrabold leading-tight ${
                      isPneumonia
                        ? "text-[#c81e2f] dark:text-rose-300"
                        : "text-[#0b7252] dark:text-emerald-300"
                    }`}
                  >
                    {confidencePct}%
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Findings Card */}
            <div className="bg-white dark:bg-[#0a1726] rounded-2xl p-5 border border-[#e3ecf5] dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2.5 mb-3">
                <ClipboardList className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
                <h3 className="text-[15.5px] font-bold text-[#0f2238] dark:text-white">
                  {t("findings")}
                </h3>
              </div>
              <ul className="space-y-2 pl-5 list-disc text-[14px] text-[#283f57] dark:text-slate-300 leading-relaxed">
                {record.findings.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            {/* 3. Recommendation Card */}
            <div className="bg-[#edf5fc] dark:bg-sky-950/35 rounded-2xl p-5 border border-[#dbe9f7] dark:border-sky-900/50">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-[#0f7d8b] dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[15.5px] font-bold text-[#0f2238] dark:text-white mb-1">
                    {t("recommendation")}
                  </h3>
                  <p className="text-[14px] text-[#324a62] dark:text-slate-300 leading-relaxed">
                    {record.recommendation}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centered Bottom Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={onAnalyzeAnother}
          className="inline-flex items-center justify-center gap-2.5 min-w-[260px] bg-white dark:bg-[#0f2234] hover:bg-slate-50 dark:hover:bg-[#152c42] text-[#11263c] dark:text-slate-100 border border-[#cfdce9] dark:border-slate-700 font-semibold text-[15px] px-7 py-3.5 rounded-xl shadow-[0_6px_18px_rgba(15,23,42,0.06)] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("analyzeAnother")}</span>
        </button>

        <button
          type="button"
          onClick={onSaveAndQueue}
          className="inline-flex items-center justify-center gap-2.5 min-w-[260px] bg-gradient-to-r from-[#0e8b80] to-[#0a6f68] hover:from-[#0f988c] hover:to-[#0c7e76] text-white font-semibold text-[15px] px-7 py-3.5 rounded-xl shadow-[0_10px_24px_rgba(13,138,126,0.3)] transition-all cursor-pointer"
        >
          {isAlreadySaved ? (
            <>
              <Check className="w-4 h-4" />
              <span>Saved in Queue — View Queue</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{t("saveAddQueue")}</span>
            </>
          )}
        </button>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFullscreenOpen(false)}
        >
          <div
            className="relative w-full max-w-[860px] bg-[#091522] border border-slate-700 rounded-2xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 text-white">
              <div className="text-sm font-semibold">
                {record.patientId} — {record.label} ({confidencePct}%)
              </div>
              <button
                onClick={() => setFullscreenOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderXrayViewport(true)}
          </div>
        </div>
      )}
    </div>
  );
}
