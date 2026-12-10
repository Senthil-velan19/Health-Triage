"use client";

import React, { useState } from "react";
import { X, Copy, Check, ShieldCheck, Lock, Send } from "lucide-react";
import { TriageRecord, formatClinicalTimestamp } from "@/lib/triageStore";

interface PacketInspectorModalProps {
  record: TriageRecord | null;
  onClose: () => void;
  onSyncSingle: (record: TriageRecord) => void;
}

export function PacketInspectorModal({
  record,
  onClose,
  onSyncSingle,
}: PacketInspectorModalProps) {
  const [copied, setCopied] = useState(false);

  if (!record) return null;

  const byteLen = new TextEncoder().encode(record.packet).length;
  const parts = record.packet.split(":");
  const checksum = parts[5] || "—";

  const copyPacket = () => {
    navigator.clipboard.writeText(record.packet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#0e1f30] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[17px] font-bold text-[#0f2238] dark:text-white">
              SMS Triage Packet — {record.patientId}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatClinicalTimestamp(record.createdAt)} • {byteLen} / 140 bytes
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Raw SMS Payload Box */}
        <div className="bg-[#0b1c2c] text-[#5eead4] font-mono text-[13px] rounded-xl p-4 break-all flex items-center justify-between gap-3">
          <span>{record.packet}</span>
          <button
            type="button"
            onClick={copyPacket}
            className="shrink-0 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Copy SMS packet"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Integrity & Encryption Badges */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-[#edf7f5] dark:bg-teal-950/40 border border-[#ccece5] dark:border-teal-800/50 p-3 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0d8a80] shrink-0" />
            <div>
              <div className="font-bold text-[#0f2238] dark:text-white">
                SHA-256 Checksum
              </div>
              <div className="font-mono text-[#0d8a80] dark:text-teal-300">
                #{checksum}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#edf5fc] dark:bg-sky-950/40 border border-[#d6e7f7] dark:border-sky-800/50 p-3 flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#1965a3] dark:text-sky-400 shrink-0" />
            <div>
              <div className="font-bold text-[#0f2238] dark:text-white">
                Local Storage
              </div>
              <div className="text-[#35506b] dark:text-sky-300">
                {record.encryptedBlob ? "AES-GCM Encrypted" : "IndexedDB Verified"}
              </div>
            </div>
          </div>
        </div>

        {/* Gateway Logs if available */}
        {record.lastLogs && record.lastLogs.length > 0 && (
          <div className="bg-slate-50 dark:bg-[#091522] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              2G / GSM Gateway Telemetry
            </div>
            <div className="space-y-1 font-mono text-[11.5px] text-slate-600 dark:text-slate-300 max-h-28 overflow-y-auto">
              {record.lastLogs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2">
          <a
            href={`sms:?body=${encodeURIComponent(record.packet)}`}
            className="text-xs font-semibold text-[#0d8a80] hover:underline"
          >
            Open in Native SMS App →
          </a>

          {record.status !== "synced" && (
            <button
              type="button"
              onClick={() => {
                onSyncSingle(record);
                onClose();
              }}
              className="inline-flex items-center gap-2 bg-[#0d8a80] hover:bg-[#0b7970] text-white text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Transmit via GSM Gateway
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
