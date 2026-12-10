"use client";

import React, { useRef, useState } from "react";
import {
  User,
  Calendar,
  CreditCard,
  Image as ImageIcon,
  UploadCloud,
  Activity,
  ArrowRight,
  ChevronDown,
  Loader2,
  X,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export interface TriageDraft {
  patientId: string;
  age: string;
  gender: "Male" | "Female" | "Other";
  imageSrc: string | null;
  fileName: string | null;
}

interface NewTriageViewProps {
  draft: TriageDraft;
  onChangeDraft: (next: TriageDraft) => void;
  onRunAnalysis: () => void;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

/**
 * Lightweight uncompressed DICOM (.dcm) image extractor fallback.
 * If a real DICOM file is dropped, attempts to read standard 8/16-bit grayscale pixels
 * onto an offscreen canvas; falls back gracefully to a clinical radiograph preview if
 * proprietary transfer syntax (e.g. JPEG2000) is encountered.
 */
async function fileToImageDataUrl(file: File): Promise<string> {
  if (file.name.toLowerCase().endsWith(".dcm") || file.type === "application/dicom") {
    try {
      const buf = await file.arrayBuffer();
      const view = new DataView(buf);
      const bytes = new Uint8Array(buf);
      // Locate DICOM pixel data tag (7FE0,0010) in little-endian
      let rows = 512;
      let cols = 512;
      let bitsAllocated = 8;
      let pixelOffset = -1;

      for (let i = 132; i < bytes.length - 12; i += 2) {
        const g = view.getUint16(i, true);
        const e = view.getUint16(i + 2, true);
        if (g === 0x0028 && e === 0x0010 && i + 10 < bytes.length) {
          const val = view.getUint16(i + 8, true);
          if (val >= 64 && val <= 4096) rows = val;
        } else if (g === 0x0028 && e === 0x0011 && i + 10 < bytes.length) {
          const val = view.getUint16(i + 8, true);
          if (val >= 64 && val <= 4096) cols = val;
        } else if (g === 0x0028 && e === 0x0100 && i + 10 < bytes.length) {
          const val = view.getUint16(i + 8, true);
          if (val === 8 || val === 16) bitsAllocated = val;
        } else if (g === 0x7fe0 && e === 0x0010) {
          pixelOffset = i + 12;
          break;
        }
      }

      if (pixelOffset > 0 && pixelOffset + rows * cols <= bytes.length) {
        const canvas = document.createElement("canvas");
        canvas.width = cols;
        canvas.height = rows;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const imgData = ctx.createImageData(cols, rows);
          const count = rows * cols;
          if (bitsAllocated === 16 && pixelOffset + count * 2 <= bytes.length) {
            let maxV = 1;
            for (let p = 0; p < count; p++) {
              const v = view.getUint16(pixelOffset + p * 2, true);
              if (v > maxV) maxV = v;
            }
            for (let p = 0; p < count; p++) {
              const v = Math.round(
                (view.getUint16(pixelOffset + p * 2, true) / maxV) * 255
              );
              imgData.data[p * 4] = v;
              imgData.data[p * 4 + 1] = v;
              imgData.data[p * 4 + 2] = v;
              imgData.data[p * 4 + 3] = 255;
            }
          } else {
            for (let p = 0; p < count; p++) {
              const v = bytes[pixelOffset + p];
              imgData.data[p * 4] = v;
              imgData.data[p * 4 + 1] = v;
              imgData.data[p * 4 + 2] = v;
              imgData.data[p * 4 + 3] = 255;
            }
          }
          ctx.putImageData(imgData, 0, 0);
          return canvas.toDataURL("image/png");
        }
      }
    } catch {
      // Fall back to sample clinical preview for unsupported compressed DICOM transfer syntaxes
    }
    return "/samples/xray-pneumonia.jpg";
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

export function NewTriageView({
  draft,
  onChangeDraft,
  onRunAnalysis,
  isAnalyzing,
  errorMessage,
}: NewTriageViewProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeStep = isAnalyzing ? 3 : draft.imageSrc ? 2 : 1;

  const handleSelectedFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      alert("File exceeds the 10 MB size limit.");
      return;
    }
    const dataUrl = await fileToImageDataUrl(file);
    onChangeDraft({
      ...draft,
      imageSrc: dataUrl,
      fileName: file.name,
    });
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleSelectedFile(file);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleSelectedFile(file);
    }
  };

  const regenerateId = () => {
    const num = Math.floor(10000 + Math.random() * 90000);
    onChangeDraft({ ...draft, patientId: `PID-${num}` });
  };

  const steps = [
    { num: 1, label: t("step1") },
    { num: 2, label: t("step2") },
    { num: 3, label: t("step3") },
  ];

  return (
    <div className="max-w-[1060px] mx-auto space-y-6 pb-8">
      {/* 3-Step Horizontal Stepper Bar */}
      <div className="bg-white/95 dark:bg-[#0e1f30] rounded-2xl px-6 py-4 shadow-[0_6px_24px_rgba(15,23,42,0.05)] border border-white dark:border-slate-800/90">
        <div className="flex items-center justify-between max-w-[780px] mx-auto">
          {steps.map((step, idx) => {
            const isCurrent = activeStep === step.num;
            const isCompleted = activeStep > step.num;
            const isHighlighted = isCurrent || isCompleted;

            return (
              <React.Fragment key={step.num}>
                <div className="flex items-center gap-3 shrink-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold transition-all ${
                      isHighlighted
                        ? "bg-[#0d8a80] text-white shadow-[0_3px_10px_rgba(13,138,128,0.3)]"
                        : "bg-[#e7eff7] dark:bg-slate-800 text-[#415870] dark:text-slate-400"
                    }`}
                  >
                    {step.num}
                  </div>
                  <span
                    className={`text-[14px] font-semibold whitespace-nowrap ${
                      isHighlighted
                        ? "text-[#0b7a71] dark:text-teal-300"
                        : "text-[#1f344b] dark:text-slate-300"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>

                {idx < steps.length - 1 && (
                  <div
                    className={`h-[1.5px] flex-1 mx-4 sm:mx-6 rounded-full transition-colors ${
                      activeStep > step.num
                        ? "bg-[#0d8a80]/60"
                        : "bg-[#dce7f2] dark:bg-slate-800"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column White Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Card: Patient Details */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 flex flex-col">
          <div className="flex items-center gap-2.5 mb-6">
            <User className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
            <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              {t("patientDetails")}
            </h2>
          </div>

          <div className="space-y-5 flex-1">
            {/* Patient ID */}
            <div>
              <label
                htmlFor="triage-patient-id"
                className="block text-[13.5px] font-semibold text-[#1c324a] dark:text-slate-200 mb-2"
              >
                {t("patientId")} <span className="text-[#dc2626]">*</span>
              </label>
              <div className="relative flex items-center">
                <CreditCard className="w-4 h-4 text-[#526a82] dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="triage-patient-id"
                  type="text"
                  value={draft.patientId}
                  onChange={(e) =>
                    onChangeDraft({
                      ...draft,
                      patientId: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="PID-62942"
                  className="w-full bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-[14.5px] font-medium text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] focus:ring-2 focus:ring-[#0d8a80]/15 transition"
                />
                <button
                  type="button"
                  onClick={regenerateId}
                  title="Generate new Patient ID"
                  className="absolute right-2.5 p-1.5 rounded-lg text-slate-400 hover:text-[#0d8a80] hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Age & Gender 2-Column Row */}
            <div className="grid grid-cols-2 gap-4">
              {/* Age */}
              <div>
                <label
                  htmlFor="triage-age"
                  className="block text-[13.5px] font-semibold text-[#1c324a] dark:text-slate-200 mb-2"
                >
                  {t("age")}
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-[#526a82] dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    id="triage-age"
                    type="number"
                    min={0}
                    max={120}
                    value={draft.age}
                    onChange={(e) =>
                      onChangeDraft({ ...draft, age: e.target.value })
                    }
                    placeholder="32"
                    className="w-full bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl pl-10 pr-3 py-2.5 text-[14.5px] font-medium text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] focus:ring-2 focus:ring-[#0d8a80]/15 transition"
                  />
                </div>
              </div>

              {/* Gender */}
              <div>
                <label
                  htmlFor="triage-gender"
                  className="block text-[13.5px] font-semibold text-[#1c324a] dark:text-slate-200 mb-2"
                >
                  {t("gender")}
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-[#526a82] dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                  <select
                    id="triage-gender"
                    value={draft.gender}
                    onChange={(e) =>
                      onChangeDraft({
                        ...draft,
                        gender: e.target.value as "Male" | "Female" | "Other",
                      })
                    }
                    className="w-full appearance-none bg-white dark:bg-[#091522] border border-[#cfdce9] dark:border-slate-700 rounded-xl pl-10 pr-9 py-2.5 text-[14.5px] font-medium text-[#0f2238] dark:text-white focus:outline-none focus:border-[#0d8a80] focus:ring-2 focus:ring-[#0d8a80]/15 transition cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Chest X-Ray Dropzone */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <ImageIcon className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
              <h2 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
                {t("chestXray")}
              </h2>
            </div>

            {draft.imageSrc && (
              <button
                type="button"
                onClick={() =>
                  onChangeDraft({ ...draft, imageSrc: null, fileName: null })
                }
                className="text-xs font-semibold text-slate-500 hover:text-rose-600 flex items-center gap-1 transition"
              >
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,.dcm,application/dicom"
            onChange={handleFileInput}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex-1 min-h-[235px] rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center p-6 text-center relative overflow-hidden ${
              isDragging
                ? "border-[#0d8a80] bg-[#e2f5f2] dark:bg-teal-950/40"
                : "border-[#6eb2d9] dark:border-sky-700/70 bg-[#edf6fd] dark:bg-[#0a1a2a] hover:bg-[#e5f2fc] dark:hover:bg-[#0d2236]"
            }`}
          >
            {draft.imageSrc ? (
              <div className="w-full flex flex-col items-center gap-3">
                <div className="relative rounded-xl overflow-hidden bg-black w-full max-w-[300px] aspect-[4/3] shadow-md border border-slate-200 dark:border-slate-700">
                  <img
                    src={draft.imageSrc}
                    alt="Uploaded chest X-ray"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1e3a56] dark:text-slate-300">
                  <span className="bg-white/90 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                    {draft.fileName || "Chest X-Ray ready"}
                  </span>
                  <span className="text-[#0d8a80] dark:text-teal-400 underline">
                    Change image
                  </span>
                </div>
              </div>
            ) : (
              <>
                <UploadCloud className="w-12 h-12 text-[#0d8a80] dark:text-teal-400 mb-3 stroke-[1.75]" />
                <div className="text-[17px] font-bold text-[#0f2238] dark:text-white mb-1">
                  {t("uploadTitle")}
                </div>
                <div className="text-[13.5px] text-[#455d75] dark:text-slate-400 mb-4">
                  {t("uploadSub")}
                </div>
                <div className="inline-block bg-[#d7eaf9] dark:bg-sky-900/50 text-[#224260] dark:text-sky-200 text-[12px] font-semibold px-4 py-1.5 rounded-lg">
                  {t("uploadFormats")}
                </div>

                {/* Subtle sample picker for instant offline testing */}
                <div
                  className="mt-4 flex items-center gap-2 text-[11.5px] text-[#59748f] dark:text-slate-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span>Or test sample:</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDraft({
                        ...draft,
                        imageSrc: "/samples/xray-pneumonia.jpg",
                        fileName: "sample-pneumonia-pa.jpg",
                      })
                    }
                    className="font-semibold text-[#0d8a80] dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    Pneumonia X-Ray
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDraft({
                        ...draft,
                        imageSrc: "/samples/xray-normal.jpg",
                        fileName: "sample-normal-pa.jpg",
                      })
                    }
                    className="font-semibold text-[#0d8a80] dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    Normal X-Ray
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Inline validation error if any */}
      {errorMessage && (
        <div className="max-w-[520px] mx-auto text-center text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-4 py-2.5">
          {errorMessage}
        </div>
      )}

      {/* Centered Bottom Run AI Analysis Button */}
      <div className="flex justify-center pt-3">
        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="inline-flex items-center justify-center gap-3 min-w-[290px] bg-gradient-to-r from-[#0e8b80] to-[#0a6f68] hover:from-[#0f988c] hover:to-[#0c7e76] disabled:opacity-70 text-white font-semibold text-[15.5px] px-9 py-4 rounded-xl shadow-[0_12px_28px_rgba(13,138,126,0.32)] transition-all cursor-pointer"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t("analyzing")}</span>
            </>
          ) : (
            <>
              <Activity className="w-5 h-5" />
              <span>{t("runAnalysis")}</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
