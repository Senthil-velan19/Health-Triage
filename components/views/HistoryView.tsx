"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Search,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Cloud,
  MoreHorizontal,
  Eye,
  FileCode2,
  Send,
  Trash2,
} from "lucide-react";
import { LungsIcon } from "@/components/MedicalIcons";
import { TriageRecord, formatClinicalTimestamp } from "@/lib/triageStore";
import { useTranslation } from "@/lib/i18n";

interface HistoryViewProps {
  records: TriageRecord[];
  onViewResult: (record: TriageRecord) => void;
  onInspectPacket: (record: TriageRecord) => void;
  onSyncSingle: (record: TriageRecord) => void;
  onDeleteRecord: (id: string) => void;
}

type DateFilter = "7d" | "today" | "30d" | "all";

const DATE_FILTER_LABELS: Record<DateFilter, string> = {
  "7d": "Last 7 Days",
  today: "Today",
  "30d": "Last 30 Days",
  all: "All Time",
};

const PAGE_SIZE = 5;

export function HistoryView({
  records,
  onViewResult,
  onInspectPacket,
  onSyncSingle,
  onDeleteRecord,
}: HistoryViewProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("7d");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
        setDateDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const filteredRecords = useMemo(() => {
    const now = Date.now();
    const day = 24 * 3600 * 1000;
    const q = searchQuery.trim().toLowerCase();

    return records.filter((rec) => {
      if (
        q &&
        !rec.patientId.toLowerCase().includes(q) &&
        !rec.label.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (dateFilter === "today") {
        const d = new Date(rec.createdAt);
        const n = new Date();
        return (
          d.getFullYear() === n.getFullYear() &&
          d.getMonth() === n.getMonth() &&
          d.getDate() === n.getDate()
        );
      }
      if (dateFilter === "7d") {
        return now - rec.createdAt <= 7 * day;
      }
      if (dateFilter === "30d") {
        return now - rec.createdAt <= 30 * day;
      }
      return true;
    });
  }, [records, searchQuery, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filteredRecords.slice(startIdx, startIdx + PAGE_SIZE);

  const allOnPageSelected =
    pageItems.length > 0 && pageItems.every((r) => selectedIds.has(r.id));

  const toggleAllOnPage = () => {
    if (allOnPageSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(pageItems.map((r) => r.id)));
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

  const showingStart = filteredRecords.length === 0 ? 0 : startIdx + 1;
  const showingEnd = Math.min(startIdx + PAGE_SIZE, filteredRecords.length);

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="max-w-[1060px] mx-auto space-y-5 pb-8" ref={containerRef}>
      {/* Search + Date Filter Bar */}
      <div className="flex flex-wrap items-center gap-3.5">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[240px] max-w-[380px]">
          <Search className="w-4 h-4 text-[#566e85] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t("searchPlaceholder")}
            className="w-full bg-white dark:bg-[#0e1f30] border border-[#cfdce9] dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-[14px] text-[#0f2238] dark:text-white placeholder:text-[#6f849a] shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#0d8a80] focus:ring-2 focus:ring-[#0d8a80]/15 transition"
          />
        </div>

        {/* Date Range Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDateDropdownOpen((o) => !o)}
            className="inline-flex items-center gap-2.5 bg-white dark:bg-[#0e1f30] border border-[#cfdce9] dark:border-slate-700 rounded-xl px-4 py-2.5 text-[14px] font-semibold text-[#172c42] dark:text-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#2c435a] dark:text-slate-300" />
            <span>{DATE_FILTER_LABELS[dateFilter]}</span>
            <ChevronDown className="w-4 h-4 text-slate-500" />
          </button>

          {dateDropdownOpen && (
            <div className="absolute left-0 mt-2 w-44 rounded-xl bg-white dark:bg-[#0e1f30] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40">
              {(Object.keys(DATE_FILTER_LABELS) as DateFilter[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setDateFilter(key);
                    setPage(1);
                    setDateDropdownOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-[13.5px] font-medium transition ${
                    dateFilter === key
                      ? "bg-[#e3f6f2] dark:bg-teal-900/40 text-[#0c7a74] dark:text-teal-300 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {DATE_FILTER_LABELS[key]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* History Data Table Card */}
      <div className="bg-white dark:bg-[#0e1f30] rounded-2xl shadow-[0_8px_28px_rgba(15,23,42,0.055)] border border-white dark:border-slate-800/90 overflow-visible">
        <div className="overflow-x-auto p-4 pb-2">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#eff5fc] dark:bg-[#13293e] text-[#172c42] dark:text-slate-200 text-[13px] font-bold">
                <th className="py-3.5 pl-4 pr-2 rounded-l-xl w-11">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleAllOnPage}
                    aria-label="Select all on page"
                    className="w-4 h-4 rounded border-slate-300 accent-[#0d8a80] cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-2 w-16"></th>
                <th className="py-3.5 px-3">Patient ID</th>
                <th className="py-3.5 px-3">Diagnosis</th>
                <th className="py-3.5 px-3 text-center">Confidence</th>
                <th className="py-3.5 px-3">Date &amp; Time</th>
                <th className="py-3.5 px-3">Sync Status</th>
                <th className="py-3.5 pr-4 pl-2 rounded-r-xl w-12 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-slate-800/80 text-[14px]">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm"
                  >
                    No triage records match your search criteria.
                  </td>
                </tr>
              ) : (
                pageItems.map((rec) => {
                  const isPneu = rec.label === "Pneumonia";
                  const confPct = Math.round(rec.confidence * 100);
                  const isSynced = rec.status === "synced";

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-[#f7fafd] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(rec.id)}
                          onChange={() => toggleOne(rec.id)}
                          aria-label={`Select ${rec.patientId}`}
                          className="w-4 h-4 rounded border-slate-300 accent-[#0d8a80] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-2">
                        <button
                          type="button"
                          onClick={() => onViewResult(rec)}
                          className="block w-11 h-11 rounded-lg overflow-hidden bg-black border border-slate-200 dark:border-slate-700 shadow-xs hover:ring-2 hover:ring-[#0d8a80] transition cursor-pointer"
                          title="Open X-Ray result"
                        >
                          <img
                            src={rec.imageDataUrl}
                            alt={rec.patientId}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      </td>
                      <td className="py-3 px-3 font-bold text-[#0f2238] dark:text-white">
                        {rec.patientId}
                      </td>
                      <td className="py-3 px-3">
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
                          <span>{rec.label}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-[#0f2238] dark:text-white">
                        {confPct}%
                      </td>
                      <td className="py-3 px-3 text-[#2d435a] dark:text-slate-300 font-medium">
                        {formatClinicalTimestamp(rec.createdAt)}
                      </td>
                      <td className="py-3 px-3">
                        {isSynced ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12.5px] font-semibold bg-[#dff7ec] text-[#0c7a56] dark:bg-emerald-950/70 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t("synced")}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12.5px] font-semibold bg-[#fef3dc] text-[#b45309] dark:bg-amber-950/70 dark:text-amber-300">
                            <Cloud className="w-3.5 h-3.5" />
                            <span>{t("pending")}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 pl-2 text-right relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(openMenuId === rec.id ? null : rec.id)
                          }
                          className="p-1.5 rounded-lg text-[#455e77] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                          aria-label="Record actions"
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
                              View Full Result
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
                            {!isSynced && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onSyncSingle(rec);
                                }}
                                className="w-full px-3.5 py-2 text-[13px] font-medium text-[#0c7a74] dark:text-teal-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                              >
                                <Send className="w-4 h-4" />
                                Sync Now
                              </button>
                            )}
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
                              Delete Record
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

        {/* Pagination Footer */}
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#edf2f8] dark:border-slate-800/80">
          <div className="text-[13.5px] text-[#354c63] dark:text-slate-400 font-medium">
            Showing {showingStart} – {showingEnd} of {filteredRecords.length}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 rounded-lg border border-[#d6e2ee] dark:border-slate-700 bg-white dark:bg-[#091522] flex items-center justify-center text-[#354c63] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`w-8 h-8 rounded-lg text-[13px] font-bold transition cursor-pointer ${
                  currentPage === num
                    ? "bg-[#0d8a80] text-white shadow-[0_3px_10px_rgba(13,138,128,0.3)]"
                    : "border border-[#d6e2ee] dark:border-slate-700 bg-white dark:bg-[#091522] text-[#283f57] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-8 h-8 rounded-lg border border-[#d6e2ee] dark:border-slate-700 bg-white dark:bg-[#091522] flex items-center justify-center text-[#354c63] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
