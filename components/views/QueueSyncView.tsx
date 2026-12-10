"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Layers,
  RefreshCw,
  Clock,
  CheckCircle2,
  MoreHorizontal,
  Loader2,
  Eye,
  Copy,
  Trash2,
  Send,
  FileCode2,
} from "lucide-react";
import { LungsIcon } from "@/components/MedicalIcons";
import {
  TriageRecord,
  formatClinicalTimestamp,
} from "@/lib/triageStore";
import { useTranslation } from "@/lib/i18n";

interface QueueSyncViewProps {
  records: TriageRecord[];
  isSyncingAll: boolean;
  gsmEnabled: boolean;
  browserOnline: boolean;
  autoSyncEnabled: boolean;
  nextRetryInSec: number | null;
  onSyncAll: () => void;
  onSyncSingle: (record: TriageRecord) => void;
  onViewResult: (record: TriageRecord) => void;
  onInspectPacket: (record: TriageRecord) => void;
  onDeleteRecord: (id: string) => void;
  onEnableGsmAndSync: () => void;
}

export function QueueSyncView({
  records,
  isSyncingAll,
  gsmEnabled,
  browserOnline,
  autoSyncEnabled,
  nextRetryInSec,
  onSyncAll,
  onSyncSingle,
  onViewResult,
  onInspectPacket,
  onDeleteRecord,
  onEnableGsmAndSync,
}: QueueSyncViewProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"pending" | "synced">("pending");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pendingRecords = records.filter((r) => r.status !== "synced");
  const syncedRecords = records.filter((r) => r.status === "synced");
  const visibleRecords = activeTab === "pending" ? pendingRecords : syncedRecords;

  const allSelected =
    visibleRecords.length > 0 &&
    visibleRecords.every((r) => selectedIds.has(r.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleRecords.map((r) => r.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopyPacket = (rec: TriageRecord) => {
    navigator.clipboard.writeText(rec.packet);
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 1800);
    setOpenMenuId(null);
  };

  return (
    <div className="max-w-[1060px] mx-auto space-y-6 pb-8" ref={menuContainerRef}>
      {/* Top Offline Queue Summary Banner Card */}
      <div className="bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left Icon + Copy */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#dff5f1] dark:bg-teal-950/70 flex items-center justify-center shrink-0">
            <Layers className="w-8 h-8 text-[#0d8a80] dark:text-teal-400" />
          </div>
          <div>
            <h2 className="text-[19px] font-bold text-[#0f2238] dark:text-white leading-snug">
              {t("offlineQueue")}
            </h2>
            <p className="text-[13.5px] text-[#455e77] dark:text-slate-400 max-w-[360px] leading-relaxed mt-0.5">
              {t("offlineQueueSub")}
            </p>
            {/* Live Auto-Sync Status Indicator */}
            <div className="mt-2 inline-flex items-center gap-2 text-[12px] font-semibold">
              {isSyncingAll ? (
                <span className="inline-flex items-center gap-1.5 text-[#0d8a80] dark:text-teal-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Auto-syncing pending packets to central server...
                </span>
              ) : !browserOnline || !gsmEnabled ? (
                <span className="inline-flex items-center gap-1.5 text-[#b45309] dark:text-amber-300">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  {!browserOnline
                    ? "Device offline — will sync automatically when network returns"
                    : "GSM paused — will auto-sync as soon as GSM is enabled"}
                </span>
              ) : !autoSyncEnabled ? (
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  Auto-sync paused in Settings (manual Sync Now active)
                </span>
              ) : nextRetryInSec !== null && pendingRecords.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[#0d8a80] dark:text-teal-300">
                  <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
                  2G timeout — automatic retry in {nextRetryInSec}s
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#0b7a5e] dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Auto-sync active • Automatically sends when network is available
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Middle Stats with Hairline Vertical Dividers */}
        <div className="flex items-center gap-0">
          <div className="border-l border-[#dce7f2] dark:border-slate-700/80 px-7 text-center">
            <div className="text-[32px] font-extrabold text-[#0d8a80] dark:text-teal-400 leading-none">
              {pendingRecords.length}
            </div>
            <div className="text-[13.5px] font-semibold text-[#182e46] dark:text-slate-300 mt-1.5">
              {t("pending")}
            </div>
          </div>

          <div className="border-l border-[#dce7f2] dark:border-slate-700/80 px-7 text-center">
            <div className="text-[32px] font-extrabold text-[#2b4259] dark:text-slate-100 leading-none">
              {syncedRecords.length}
            </div>
            <div className="text-[13.5px] font-semibold text-[#182e46] dark:text-slate-300 mt-1.5">
              {t("synced")}
            </div>
          </div>

          <div className="border-l border-[#dce7f2] dark:border-slate-700/80 pl-7">
            <button
              type="button"
              onClick={gsmEnabled ? onSyncAll : onEnableGsmAndSync}
              disabled={isSyncingAll || pendingRecords.length === 0}
              className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#0e8b80] to-[#0a6f68] hover:from-[#0f988c] hover:to-[#0c7e76] disabled:opacity-55 text-white font-semibold text-[15px] px-7 py-3.5 rounded-xl shadow-[0_8px_22px_rgba(13,138,126,0.3)] transition-all cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-[18px] h-[18px] ${
                  isSyncingAll ? "animate-spin" : ""
                }`}
              />
              <span>{isSyncingAll ? t("syncing") : t("syncNow")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Tabbed Queue Table Card */}
      <div className="bg-white dark:bg-[#0e1f30] rounded-2xl shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 overflow-visible">
        {/* Segmented Tabs Header */}
        <div className="p-4 pb-3 flex items-center">
          <div className="inline-flex rounded-xl border border-[#dce7f2] dark:border-slate-700 overflow-hidden bg-[#f4f8fc] dark:bg-[#091522]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("pending");
                setSelectedIds(new Set());
              }}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-[14px] font-semibold transition-all cursor-pointer ${
                activeTab === "pending"
                  ? "bg-[#d5f3ed] dark:bg-teal-900/60 text-[#0d3b38] dark:text-teal-200"
                  : "text-[#425a72] dark:text-slate-400 hover:text-[#0f2238] dark:hover:text-slate-200"
              }`}
            >
              <Clock className="w-4 h-4 text-[#0d8a80] dark:text-teal-400" />
              <span>
                {t("pending")} ({pendingRecords.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("synced");
                setSelectedIds(new Set());
              }}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-[14px] font-semibold transition-all cursor-pointer border-l border-[#dce7f2] dark:border-slate-700 ${
                activeTab === "synced"
                  ? "bg-[#d5f3ed] dark:bg-teal-900/60 text-[#0d3b38] dark:text-teal-200"
                  : "text-[#425a72] dark:text-slate-400 hover:text-[#0f2238] dark:hover:text-slate-200"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-[#456079] dark:text-slate-400" />
              <span>
                {t("synced")} ({syncedRecords.length})
              </span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[#eff5fc] dark:bg-[#13293e] text-[#172c42] dark:text-slate-200 text-[13px] font-bold">
                <th className="py-3.5 pl-4 pr-2 rounded-l-xl w-11">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all"
                    className="w-4 h-4 rounded border-slate-300 text-[#0d8a80] focus:ring-[#0d8a80] cursor-pointer accent-[#0d8a80]"
                  />
                </th>
                <th className="py-3.5 px-3">Patient ID</th>
                <th className="py-3.5 px-3">Diagnosis</th>
                <th className="py-3.5 px-3">Created</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 pr-4 pl-2 rounded-r-xl w-14 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-slate-800/80 text-[14px]">
              {visibleRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm"
                  >
                    {activeTab === "pending"
                      ? "All triage packets have been synced with the central server."
                      : "No synced triage packets yet."}
                  </td>
                </tr>
              ) : (
                visibleRecords.map((rec) => {
                  const isPneu = rec.label === "Pneumonia";
                  const confPct = Math.round(rec.confidence * 100);
                  const isRowSyncing = rec.status === "syncing";

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-[#f7fafd] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(rec.id)}
                          onChange={() => toggleOne(rec.id)}
                          aria-label={`Select ${rec.patientId}`}
                          className="w-4 h-4 rounded border-slate-300 text-[#0d8a80] focus:ring-[#0d8a80] cursor-pointer accent-[#0d8a80]"
                        />
                      </td>
                      <td className="py-4 px-3 font-bold text-[#0f2238] dark:text-white">
                        {rec.patientId}
                      </td>
                      <td className="py-4 px-3">
                        <span
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-bold ${
                            isPneu
                              ? "bg-[#ffe8eb] text-[#b91c2c] dark:bg-rose-950/60 dark:text-rose-300"
                              : "bg-[#dff7ec] text-[#0b6f50] dark:bg-emerald-950/60 dark:text-emerald-300"
                          }`}
                        >
                          <LungsIcon
                            className={`w-4 h-4 ${
                              isPneu
                                ? "text-[#dc2626] dark:text-rose-400"
                                : "text-[#10b981] dark:text-emerald-400"
                            }`}
                            strokeWidth={2}
                          />
                          <span>
                            {rec.label} ({confPct}%)
                          </span>
                        </span>
                      </td>
                      <td className="py-4 px-3 text-[#2d435a] dark:text-slate-300 font-medium">
                        {formatClinicalTimestamp(rec.createdAt)}
                      </td>
                      <td className="py-4 px-3">
                        {rec.status === "synced" ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12.5px] font-semibold bg-[#dff7ec] text-[#0c7a56] dark:bg-emerald-950/70 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t("synced")}</span>
                          </span>
                        ) : isRowSyncing ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12.5px] font-semibold bg-[#dbeafe] text-[#1d4ed8] dark:bg-sky-950/70 dark:text-sky-300">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t("syncing")}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12.5px] font-semibold bg-[#fef3dc] text-[#b45309] dark:bg-amber-950/70 dark:text-amber-300">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{t("pendingSync")}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 pr-4 pl-2 text-right relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(openMenuId === rec.id ? null : rec.id)
                          }
                          className="p-1.5 rounded-lg text-[#455e77] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                          aria-label="Row actions"
                        >
                          <MoreHorizontal className="w-5 h-5" />
                        </button>

                        {openMenuId === rec.id && (
                          <div className="absolute right-4 mt-1 w-48 rounded-xl bg-white dark:bg-[#0e1f30] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 text-left">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onViewResult(rec);
                              }}
                              className="w-full px-3.5 py-2 text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                            >
                              <Eye className="w-4 h-4 text-[#0d8a80]" />
                              View Triage Result
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onInspectPacket(rec);
                              }}
                              className="w-full px-3.5 py-2 text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                            >
                              <FileCode2 className="w-4 h-4 text-sky-600" />
                              Inspect SMS Packet
                            </button>
                            {rec.status !== "synced" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onSyncSingle(rec);
                                }}
                                className="w-full px-3.5 py-2 text-[13px] font-medium text-[#0c7a74] dark:text-teal-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                              >
                                <Send className="w-4 h-4" />
                                Transmit Now
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyPacket(rec)}
                              className="w-full px-3.5 py-2 text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                            >
                              <Copy className="w-4 h-4 text-slate-500" />
                              {copiedId === rec.id
                                ? "Copied!"
                                : "Copy <140B Packet"}
                            </button>
                            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onDeleteRecord(rec.id);
                              }}
                              className="w-full px-3.5 py-2 text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete Entry
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
