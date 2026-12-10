/**
 * Unified IndexedDB Store for EdgeTriage History & Offline Sync Queue
 * -------------------------------------------------------------------
 * Persists triage results, thumbnails, <140-byte tamper-proof SMS packets,
 * optional AES-GCM encrypted envelopes, and transmission statuses locally
 * in IndexedDB so all clinic records survive offline reloads.
 */

import { BoundingBox, compressInference } from "./securePayload";

export type TriageStatus = "pending" | "syncing" | "synced" | "failed";

export interface TriageRecord {
  id: string;
  patientId: string;
  age: number | null;
  gender: "Male" | "Female" | "Other";
  label: "Pneumonia" | "Normal";
  confidence: number; // 0.0 to 1.0
  boundingBox: BoundingBox | null;
  findings: string[];
  recommendation: string;
  packet: string;
  encryptedBlob?: string;
  imageDataUrl: string;
  createdAt: number;
  syncedAt?: number;
  gatewayMessageId?: string;
  status: TriageStatus;
  attempts: number;
  lastLogs?: string[];
}

const DB_NAME = "EdgeTriageClinicalDB";
const STORE_NAME = "triageRecords";
const DB_VERSION = 1;
const SEEDED_FLAG = "edgetriage_clinical_seeded_v1";

function openClinicalDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("IndexedDB is only available in browser environments."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(new Error("Failed to open EdgeTriageClinicalDB"));
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
        store.createIndex("status", "status", { unique: false });
      }
    };
  });
}

/**
 * Generates human-readable clinical findings from the model label and bounding box.
 */
export function buildClinicalFindings(
  label: "Pneumonia" | "Normal",
  box: BoundingBox | null
): { findings: string[]; recommendation: string } {
  if (label === "Pneumonia") {
    let region = "right lower";
    if (box) {
      const cy = (box.ymin + box.ymax) / 2;
      const cx = (box.xmin + box.xmax) / 2;
      const side = cx >= 50 ? "right" : "left";
      const zone = cy < 38 ? "upper" : cy > 58 ? "lower" : "mid";
      region = `${side} ${zone}`;
    }
    return {
      findings: [
        `Lung opacity detected in the ${region} region.`,
        "Pattern is consistent with pneumonia.",
      ],
      recommendation:
        "Clinical correlation advised and consider further evaluation.",
    };
  }

  return {
    findings: [
      "Clear bilateral lung fields with no focal consolidation detected.",
      "Cardiomediastinal silhouette appears within normal screening limits.",
    ],
    recommendation:
      "No acute pulmonary abnormality identified. Follow routine clinical protocol.",
  };
}

/**
 * Optional local AES-GCM encryption using Web Crypto API for at-rest PHI protection.
 */
export async function encryptLocally(plaintext: string): Promise<string | undefined> {
  try {
    if (typeof window === "undefined" || !window.crypto?.subtle) return undefined;
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.digest(
      "SHA-256",
      enc.encode("edgetriage-local-clinic-vault-v1")
    );
    const cryptoKey = await window.crypto.subtle.importKey(
      "raw",
      keyMaterial,
      { name: "AES-GCM" },
      false,
      ["encrypt"]
    );
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const cipherBuf = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      cryptoKey,
      enc.encode(plaintext)
    );
    const combined = new Uint8Array(iv.length + cipherBuf.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(cipherBuf), iv.length);
    return btoa(String.fromCharCode(...combined));
  } catch {
    return undefined;
  }
}

export async function getAllRecords(): Promise<TriageRecord[]> {
  const db = await openClinicalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result as TriageRecord[]).sort(
        (a, b) => b.createdAt - a.createdAt
      );
      resolve(items);
    };
    req.onerror = () => reject(new Error("Failed to load triage records."));
  });
}

export async function putRecord(record: TriageRecord): Promise<void> {
  const db = await openClinicalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(new Error("Failed to save triage record."));
  });
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await openClinicalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(new Error("Failed to delete triage record."));
  });
}

/**
 * Seeds realistic clinic history records on first run so History & Queue views
 * immediately showcase pagination, thumbnails, pending sync items, and search.
 */
export async function ensureSeededRecords(): Promise<TriageRecord[]> {
  const existing = await getAllRecords();
  if (existing.length > 0 || localStorage.getItem(SEEDED_FLAG) === "1") {
    return existing;
  }

  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const seedSpecs: Array<{
    patientId: string;
    age: number;
    gender: "Male" | "Female";
    label: "Pneumonia" | "Normal";
    confidence: number;
    offsetMs: number;
    status: TriageStatus;
    box: BoundingBox | null;
  }> = [
    {
      patientId: "PID35165",
      age: 44,
      gender: "Male",
      label: "Pneumonia",
      confidence: 0.95,
      offsetMs: 1.5 * hour,
      status: "pending",
      box: { ymin: 46, xmin: 58, ymax: 77, xmax: 86 },
    },
    {
      patientId: "PID35166",
      age: 29,
      gender: "Female",
      label: "Normal",
      confidence: 0.97,
      offsetMs: 1.7 * hour,
      status: "pending",
      box: null,
    },
    {
      patientId: "PID35164",
      age: 35,
      gender: "Male",
      label: "Normal",
      confidence: 0.97,
      offsetMs: 2.2 * hour,
      status: "synced",
      box: null,
    },
    {
      patientId: "PID35163",
      age: 51,
      gender: "Female",
      label: "Normal",
      confidence: 0.93,
      offsetMs: day + 4 * hour,
      status: "synced",
      box: null,
    },
    {
      patientId: "PID35162",
      age: 62,
      gender: "Male",
      label: "Pneumonia",
      confidence: 0.92,
      offsetMs: day + 9 * hour,
      status: "synced",
      box: { ymin: 48, xmin: 56, ymax: 76, xmax: 85 },
    },
    {
      patientId: "PID35161",
      age: 27,
      gender: "Female",
      label: "Normal",
      confidence: 0.96,
      offsetMs: 2 * day + 3 * hour,
      status: "synced",
      box: null,
    },
  ];

  // Add 14 more synced historical entries (total 20: 2 Pending, 18 Synced)
  for (let i = 0; i < 14; i++) {
    const pidNum = 35160 - i;
    const isPneu = i % 3 === 1;
    seedSpecs.push({
      patientId: `PID${pidNum}`,
      age: 24 + ((i * 7) % 45),
      gender: i % 2 === 0 ? "Male" : "Female",
      label: isPneu ? "Pneumonia" : "Normal",
      confidence: isPneu ? 0.88 + (i % 9) * 0.01 : 0.92 + (i % 7) * 0.01,
      offsetMs: (3 + Math.floor(i / 2)) * day + (i % 5) * hour,
      status: "synced",
      box: isPneu ? { ymin: 45, xmin: 57, ymax: 75, xmax: 84 } : null,
    });
  }

  for (const spec of seedSpecs) {
    const packet = await compressInference({
      patientId: spec.patientId,
      label: spec.label,
      confidence: spec.confidence,
      boundingBox: spec.box,
    });
    const clinical = buildClinicalFindings(spec.label, spec.box);
    const createdAt = now - spec.offsetMs;
    const record: TriageRecord = {
      id: `rec_${spec.patientId}_${createdAt}`,
      patientId: spec.patientId,
      age: spec.age,
      gender: spec.gender,
      label: spec.label,
      confidence: spec.confidence,
      boundingBox: spec.box,
      findings: clinical.findings,
      recommendation: clinical.recommendation,
      packet,
      imageDataUrl:
        spec.label === "Pneumonia"
          ? "/samples/xray-pneumonia.jpg"
          : "/samples/xray-normal.jpg",
      createdAt,
      syncedAt: spec.status === "synced" ? createdAt + 4200 : undefined,
      gatewayMessageId:
        spec.status === "synced"
          ? `MSG_${spec.patientId.slice(-4)}A9`
          : undefined,
      status: spec.status,
      attempts: spec.status === "synced" ? 1 : 0,
    };
    await putRecord(record);
  }

  localStorage.setItem(SEEDED_FLAG, "1");
  return getAllRecords();
}

/**
 * Formats epoch timestamps like "Today, 10:24 AM", "Yesterday, 04:21 PM", or "Dec 8, 03:30 PM".
 */
export function formatClinicalTimestamp(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const timeStr = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) {
    return `Today, ${timeStr}`;
  }
  if (isSameDay(date, yesterday)) {
    return `Yesterday, ${timeStr}`;
  }
  const dateStr = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
  return `${dateStr}, ${timeStr}`;
}

/**
 * Transmits a single pending/failed record through POST /api/transmit and updates IndexedDB.
 */
export async function transmitRecord(
  record: TriageRecord
): Promise<TriageRecord> {
  const syncingRecord: TriageRecord = { ...record, status: "syncing" };
  await putRecord(syncingRecord);

  try {
    const res = await fetch("/api/transmit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packet: record.packet }),
    });
    const data = await res.json();

    if (res.ok && data.status === "TRANSMITTED") {
      const updated: TriageRecord = {
        ...record,
        status: "synced",
        syncedAt: Date.now(),
        gatewayMessageId: data.gatewayMessageId,
        attempts: record.attempts + (data.networkAttempts || 1),
        lastLogs: data.logs || [],
      };
      await putRecord(updated);
      return updated;
    }

    const failed: TriageRecord = {
      ...record,
      status: "pending",
      attempts: record.attempts + (data.networkAttempts || 1),
      lastLogs: data.logs || [data.error || "Transmission failed"],
    };
    await putRecord(failed);
    return failed;
  } catch (err) {
    const failed: TriageRecord = {
      ...record,
      status: "pending",
      attempts: record.attempts + 1,
      lastLogs: [(err as Error).message || "Network unreachable"],
    };
    await putRecord(failed);
    return failed;
  }
}

/**
 * Removes synced records older than the configured Auto-Delete retention window.
 */
export async function pruneExpiredSyncedRecords(
  windowSetting: "After 7 Days" | "After 30 Days" | "After 90 Days" | "Never"
): Promise<number> {
  if (windowSetting === "Never") return 0;
  const days =
    windowSetting === "After 7 Days"
      ? 7
      : windowSetting === "After 30 Days"
      ? 30
      : 90;
  const cutoff = Date.now() - days * 24 * 3600 * 1000;
  const all = await getAllRecords();
  let removed = 0;
  for (const r of all) {
    if (r.status === "synced" && r.createdAt < cutoff) {
      await deleteRecord(r.id);
      removed++;
    }
  }
  return removed;
}
