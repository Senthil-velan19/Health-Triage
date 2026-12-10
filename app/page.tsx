"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  PlusSquare,
  RefreshCw,
  Clock,
  Settings,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { AppSidebar, NavTab } from "@/components/AppSidebar";
import { TopStatusBar } from "@/components/TopStatusBar";
import { BottomWavesBackdrop } from "@/components/MedicalIcons";
import { HomeView } from "@/components/views/HomeView";
import { NewTriageView, TriageDraft } from "@/components/views/NewTriageView";
import { TriageResultView } from "@/components/views/TriageResultView";
import { QueueSyncView } from "@/components/views/QueueSyncView";
import { HistoryView } from "@/components/views/HistoryView";
import { SettingsView } from "@/components/views/SettingsView";
import { PacketInspectorModal } from "@/components/PacketInspectorModal";
import { useTranslation } from "@/lib/i18n";
import { useSettings, AutoDeleteWindow } from "@/lib/settingsStore";
import { usePwaStatus } from "@/lib/usePwaStatus";
import { runInference } from "@/lib/inference";
import { compressInference } from "@/lib/securePayload";
import {
  speakTriageDiagnosis,
  unlockSpeechSynthesis,
  stopVoiceAlert,
} from "@/lib/voiceAlert";
import {
  TriageRecord,
  ensureSeededRecords,
  getAllRecords,
  putRecord,
  deleteRecord,
  transmitRecord,
  buildClinicalFindings,
  encryptLocally,
  pruneExpiredSyncedRecords,
} from "@/lib/triageStore";

function createDefaultDraft(): TriageDraft {
  return {
    patientId: `PID-${Math.floor(10000 + Math.random() * 90000)}`,
    age: "32",
    gender: "Male",
    imageSrc: null,
    fileName: null,
  };
}

export default function EdgeTriageApp() {
  const { locale, t } = useTranslation();
  const { settings, updateSetting } = useSettings();
  const pwaStatus = usePwaStatus();

  // Navigation state
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Triage workflow state
  const [draft, setDraft] = useState<TriageDraft>({
    patientId: "PID-62942",
    age: "32",
    gender: "Male",
    imageSrc: null,
    fileName: null,
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<TriageRecord | null>(null);
  const [resultIsSaved, setResultIsSaved] = useState(false);
  const [resultReturnTab, setResultReturnTab] = useState<NavTab>("new-triage");

  // Records & sync state
  const [records, setRecords] = useState<TriageRecord[]>([]);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(true);
  const [nextRetryInSec, setNextRetryInSec] = useState<number | null>(null);
  const [inspectedRecord, setInspectedRecord] = useState<TriageRecord | null>(
    null
  );

  // Concurrency & backoff refs for automatic background sync
  const syncInFlightRef = useRef(false);
  const retryAttemptsRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevNetworkAvailableRef = useRef<boolean | null>(null);
  const isNetworkAvailable = browserOnline && settings.gsmEnabled;

  // Subtle toast notification
  const [toast, setToast] = useState<{
    type: "success" | "info";
    message: string;
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "info" = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3200);
    },
    []
  );

  const clearRetryTimers = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setNextRetryInSec(null);
  }, []);

  const registerSwBackgroundSync = useCallback(async () => {
    try {
      if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
      const reg = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      };
      if (reg.sync) {
        await reg.sync.register("edgetriage-auto-sync");
      }
    } catch {
      // Background Sync API not supported in this browser; foreground auto-sync still handles it
    }
  }, []);

  // Load seeded + persisted IndexedDB records on mount
  useEffect(() => {
    ensureSeededRecords()
      .then((items) => {
        setRecords(items);
        setRecordsLoaded(true);
      })
      .catch((err) => {
        console.error("Failed to initialize clinical DB:", err);
        setRecordsLoaded(true);
      });
  }, []);

  // Track real browser online/offline state and listen for SW background sync completion
  useEffect(() => {
    if (typeof window === "undefined") return;
    setBrowserOnline(navigator.onLine);

    const onOnline = () => {
      setBrowserOnline(true);
      retryAttemptsRef.current = 0;
    };

    const onOffline = () => {
      setBrowserOnline(false);
      clearRetryTimers();
      showToast(
        "Network offline — pending packets will sync automatically when connected.",
        "info"
      );
    };

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === "SW_SYNC_COMPLETE") {
        getAllRecords().then((items) => setRecords(items));
        showToast(
          `Background sync completed: ${event.data.syncedCount} packet(s) delivered.`
        );
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onSwMessage);
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      }
      clearRetryTimers();
    };
  }, [clearRetryTimers, showToast]);

  const refreshRecords = useCallback(async () => {
    const latest = await getAllRecords();
    setRecords(latest);
  }, []);

  const handleSelectTab = (tab: NavTab) => {
    stopVoiceAlert();
    setActiveResult(null);
    setActiveTab(tab);
  };

  // Step 1 -> Run on-device AI analysis
  const handleRunAnalysis = async () => {
    setAnalysisError(null);
    if (!draft.patientId.trim()) {
      setAnalysisError("Please enter a valid Patient ID before running AI analysis.");
      return;
    }
    if (!draft.imageSrc) {
      setAnalysisError(
        "Please upload a Chest X-Ray image (or click a sample below the dropzone)."
      );
      return;
    }

    // Unlock Chromium/Edge SpeechSynthesis synchronously inside the user click gesture
    if (settings.voiceAlertsEnabled) {
      unlockSpeechSynthesis();
    }

    setIsAnalyzing(true);
    try {
      const inference = await runInference(
        draft.imageSrc,
        draft.patientId.trim(),
        settings.inferenceEngine
      );

      // Compute <140-byte tamper-proof SMS packet
      const packet = await compressInference({
        patientId: inference.patientId,
        label: inference.label,
        confidence: inference.confidence,
        boundingBox: inference.boundingBox,
      });

      const clinical = buildClinicalFindings(
        inference.label,
        inference.boundingBox
      );

      const encryptedBlob = settings.patientDataEncryption
        ? await encryptLocally(
            JSON.stringify({
              patientId: inference.patientId,
              age: draft.age,
              gender: draft.gender,
              packet,
            })
          )
        : undefined;

      const parsedAge = draft.age ? parseInt(draft.age, 10) : null;
      const newRecord: TriageRecord = {
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        patientId: inference.patientId,
        age: Number.isNaN(parsedAge) ? null : parsedAge,
        gender: draft.gender,
        label: inference.label,
        confidence: inference.confidence,
        boundingBox: inference.boundingBox,
        findings: clinical.findings,
        recommendation: clinical.recommendation,
        packet,
        encryptedBlob,
        imageDataUrl: draft.imageSrc,
        createdAt: Date.now(),
        status: "pending",
        attempts: 0,
      };

      setActiveResult(newRecord);
      setResultIsSaved(false);
      setResultReturnTab("new-triage");

      // Automatically announce Normal vs Pneumonia detection as Triage Result opens
      if (settings.voiceAlertsEnabled) {
        setTimeout(() => {
          speakTriageDiagnosis(inference.label, inference.confidence, locale);
        }, 120);
      }
    } catch (err) {
      setAnalysisError(
        `AI analysis failed: ${(err as Error).message || "Unexpected error"}`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Save analyzed result into IndexedDB Queue & navigate to Queue & Sync
  const handleSaveAndQueue = async () => {
    if (!activeResult) return;
    if (!resultIsSaved) {
      await putRecord(activeResult);
      await refreshRecords();
      setResultIsSaved(true);
      await registerSwBackgroundSync();
      showToast(
        isNetworkAvailable && settings.autoSyncEnabled
          ? `${activeResult.patientId} queued — auto-syncing to central server...`
          : `${activeResult.patientId} saved offline — will auto-sync when network returns.`
      );
    }
    setActiveResult(null);
    setActiveTab("queue");
  };

  const handleAnalyzeAnother = () => {
    setActiveResult(null);
    setDraft(createDefaultDraft());
    setAnalysisError(null);
    setActiveTab("new-triage");
  };

  // Sync a single record via POST /api/transmit
  const handleSyncSingle = async (record: TriageRecord) => {
    if (!browserOnline) {
      await registerSwBackgroundSync();
      showToast(
        "Device is offline — packet will auto-sync as soon as network returns.",
        "info"
      );
      return;
    }
    if (!settings.gsmEnabled) {
      showToast(
        "GSM / Internet is paused. Toggle it ON in Settings or the top bar to transmit.",
        "info"
      );
      return;
    }

    setRecords((prev) =>
      prev.map((r) => (r.id === record.id ? { ...r, status: "syncing" } : r))
    );
    const updated = await transmitRecord(record);
    await refreshRecords();

    if (updated.status === "synced") {
      showToast(
        `${updated.patientId} synced (${updated.packet.length} bytes • ${updated.gatewayMessageId}).`
      );
    } else {
      showToast(
        `${updated.patientId} timed out on 2G link — auto-retry scheduled.`,
        "info"
      );
    }
  };

  // Sync all pending records sequentially (concurrency-safe, FIFO chronological order)
  const runSyncFlush = useCallback(
    async (reason: "manual" | "auto" = "manual") => {
      if (syncInFlightRef.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;

      const allCurrent = await getAllRecords();
      const pending = allCurrent
        .filter((r) => r.status !== "synced")
        .sort((a, b) => a.createdAt - b.createdAt);

      if (pending.length === 0) {
        clearRetryTimers();
        retryAttemptsRef.current = 0;
        return;
      }

      syncInFlightRef.current = true;
      clearRetryTimers();
      setIsSyncingAll(true);

      let successCount = 0;
      let failCount = 0;

      try {
        for (const rec of pending) {
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            failCount += pending.length - successCount - failCount;
            break;
          }
          setRecords((prev) =>
            prev.map((r) =>
              r.id === rec.id ? { ...r, status: "syncing" } : r
            )
          );
          const updated = await transmitRecord(rec);
          await refreshRecords();
          if (updated.status === "synced") successCount++;
          else failCount++;
        }
      } finally {
        syncInFlightRef.current = false;
        setIsSyncingAll(false);
      }

      if (failCount === 0 && successCount > 0) {
        retryAttemptsRef.current = 0;
        showToast(
          reason === "auto"
            ? `Auto-synced ${successCount} triage packet(s) to central server.`
            : `Synced ${successCount} triage packet(s) to central server.`
        );
      } else if (failCount > 0) {
        // Schedule automatic exponential backoff retry while online
        if (
          settings.autoSyncEnabled &&
          settings.gsmEnabled &&
          typeof navigator !== "undefined" &&
          navigator.onLine
        ) {
          const delaySec = Math.min(
            30,
            5 * Math.pow(2, retryAttemptsRef.current)
          );
          retryAttemptsRef.current += 1;
          setNextRetryInSec(delaySec);

          countdownTimerRef.current = setInterval(() => {
            setNextRetryInSec((prev) => (prev !== null && prev > 1 ? prev - 1 : null));
          }, 1000);

          retryTimerRef.current = setTimeout(() => {
            clearRetryTimers();
            runSyncFlush("auto");
          }, delaySec * 1000);

          showToast(
            successCount > 0
              ? `Auto-synced ${successCount}; ${failCount} timed out on 2G — retrying in ${delaySec}s.`
              : `2G timeout on ${failCount} packet(s) — auto-retrying in ${delaySec}s.`,
            "info"
          );
        } else {
          showToast(
            `Synced ${successCount}, ${failCount} still pending (will auto-sync when connected).`,
            "info"
          );
        }
      }
    },
    [
      clearRetryTimers,
      refreshRecords,
      settings.autoSyncEnabled,
      settings.gsmEnabled,
      showToast,
    ]
  );

  const handleSyncAll = useCallback(() => {
    retryAttemptsRef.current = 0;
    runSyncFlush("manual");
  }, [runSyncFlush]);

  // Automatic Sync Trigger: fires whenever network becomes available or new pending items exist while online
  const pendingCount = records.filter((r) => r.status !== "synced").length;

  useEffect(() => {
    if (!recordsLoaded) return;

    const wasAvailable = prevNetworkAvailableRef.current;
    prevNetworkAvailableRef.current = isNetworkAvailable;

    if (!isNetworkAvailable || !settings.autoSyncEnabled) {
      clearRetryTimers();
      return;
    }

    if (pendingCount === 0) {
      clearRetryTimers();
      retryAttemptsRef.current = 0;
      return;
    }

    // If a retry countdown is already armed (from a 2G drop), don't immediately re-fire
    if (syncInFlightRef.current || retryTimerRef.current) {
      return;
    }

    // Notify when network transitions from offline -> online with queued items
    if (wasAvailable === false) {
      retryAttemptsRef.current = 0;
      showToast(
        `Network available — automatically syncing ${pendingCount} pending packet(s)...`,
        "info"
      );
    }

    const timer = setTimeout(() => {
      runSyncFlush("auto");
    }, wasAvailable === false ? 300 : 750);

    return () => clearTimeout(timer);
  }, [
    recordsLoaded,
    isNetworkAvailable,
    settings.autoSyncEnabled,
    pendingCount,
    clearRetryTimers,
    runSyncFlush,
    showToast,
  ]);

  const handleEnableGsmAndSync = async () => {
    updateSetting("gsmEnabled", true);
    if (!browserOnline) {
      showToast(
        "GSM enabled, waiting for device network to reconnect...",
        "info"
      );
      return;
    }
    showToast("GSM / Internet enabled — syncing pending packets...", "info");
    await runSyncFlush("manual");
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteRecord(id);
    await refreshRecords();
    showToast("Triage record removed from local storage.", "info");
  };

  const handleViewExistingResult = (record: TriageRecord, fromTab: NavTab) => {
    setActiveResult(record);
    setResultIsSaved(true);
    setResultReturnTab(fromTab);
  };

  const handleAutoDeletePrune = async (windowVal: AutoDeleteWindow) => {
    const removed = await pruneExpiredSyncedRecords(windowVal);
    if (removed > 0) {
      await refreshRecords();
      showToast(`Auto-cleaned ${removed} expired synced record(s).`, "info");
    }
  };

  // Build exact Top Left Page Header matching all 6 reference screens
  const renderPageHeaderLeft = () => {
    if (activeResult) {
      return (
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              setActiveResult(null);
              setActiveTab(resultReturnTab);
            }}
            className="w-10 h-10 rounded-xl bg-white/80 dark:bg-[#0e1f30] hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-[#13293f] dark:text-slate-100 shadow-xs transition cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[24px] font-extrabold text-[#0c2035] dark:text-white leading-tight tracking-tight">
              {t("resultTitle")}
            </h1>
            <p className="text-[13.5px] text-[#455e77] dark:text-slate-400">
              {t("resultSub")}
            </p>
          </div>
        </div>
      );
    }

    if (activeTab === "home") {
      return null;
    }

    const headerMap: Record<
      Exclude<NavTab, "home">,
      {
        icon: React.ComponentType<{ className?: string }>;
        title: string;
        subtitle: string;
      }
    > = {
      "new-triage": {
        icon: PlusSquare,
        title: t("newTriageTitle"),
        subtitle: t("newTriageSub"),
      },
      queue: {
        icon: RefreshCw,
        title: t("queueTitle"),
        subtitle: t("queueSub"),
      },
      history: {
        icon: Clock,
        title: t("historyTitle"),
        subtitle: t("historySub"),
      },
      settings: {
        icon: Settings,
        title: t("settingsTitle"),
        subtitle: t("settingsSub"),
      },
    };

    const meta = headerMap[activeTab];
    const Icon = meta.icon;

    return (
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#0e1f30] border border-slate-200/70 dark:border-slate-700/80 shadow-[0_3px_12px_rgba(15,23,42,0.05)] flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-[#0d8a80] dark:text-teal-400" />
        </div>
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0c2035] dark:text-white leading-tight tracking-tight">
            {meta.title}
          </h1>
          <p className="text-[13.5px] text-[#455e77] dark:text-slate-400">
            {meta.subtitle}
          </p>
        </div>
      </div>
    );
  };

  // Highlight "New Triage" in sidebar when viewing a freshly analyzed result
  const sidebarActiveTab: NavTab = activeResult ? resultReturnTab : activeTab;

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-[#f2f7fc] via-[#edf4fb] to-[#e7f1fa] dark:from-[#07131f] dark:via-[#081725] dark:to-[#0a1d2e] relative">
      {/* Persistent Deep-Navy Sidebar with Rural Clinic Artwork */}
      <AppSidebar
        activeTab={sidebarActiveTab}
        onSelectTab={handleSelectTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Flowing Layered Blue Waves at Bottom of Main Viewport */}
      <BottomWavesBackdrop />

      {/* Main Content Workspace */}
      <main className="flex-1 md:ml-[228px] relative z-10 min-h-screen px-5 sm:px-8 lg:px-10 pt-6 pb-16 overflow-x-hidden">
        <TopStatusBar
          leftContent={renderPageHeaderLeft()}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          browserOnline={browserOnline}
          isAutoSyncing={isSyncingAll}
        />

        {/* Active Screen */}
        {activeResult ? (
          <TriageResultView
            record={activeResult}
            isAlreadySaved={resultIsSaved}
            onAnalyzeAnother={handleAnalyzeAnother}
            onSaveAndQueue={handleSaveAndQueue}
          />
        ) : activeTab === "home" ? (
          <HomeView
            onStartNewTriage={() => setActiveTab("new-triage")}
            onViewHistory={() => setActiveTab("history")}
          />
        ) : activeTab === "new-triage" ? (
          <NewTriageView
            draft={draft}
            onChangeDraft={setDraft}
            onRunAnalysis={handleRunAnalysis}
            isAnalyzing={isAnalyzing}
            errorMessage={analysisError}
          />
        ) : activeTab === "queue" ? (
          <QueueSyncView
            records={records}
            isSyncingAll={isSyncingAll}
            gsmEnabled={settings.gsmEnabled}
            browserOnline={browserOnline}
            autoSyncEnabled={settings.autoSyncEnabled}
            nextRetryInSec={nextRetryInSec}
            onSyncAll={handleSyncAll}
            onSyncSingle={handleSyncSingle}
            onViewResult={(rec) => handleViewExistingResult(rec, "queue")}
            onInspectPacket={setInspectedRecord}
            onDeleteRecord={handleDeleteRecord}
            onEnableGsmAndSync={handleEnableGsmAndSync}
          />
        ) : activeTab === "history" ? (
          <HistoryView
            records={records}
            onViewResult={(rec) => handleViewExistingResult(rec, "history")}
            onInspectPacket={setInspectedRecord}
            onSyncSingle={handleSyncSingle}
            onDeleteRecord={handleDeleteRecord}
          />
        ) : (
          <SettingsView
            pwaStatus={pwaStatus}
            onRunAutoDeletePrune={handleAutoDeletePrune}
          />
        )}
      </main>

      {/* SMS Packet & Telemetry Inspector Modal */}
      <PacketInspectorModal
        record={inspectedRecord}
        onClose={() => setInspectedRecord(null)}
        onSyncSingle={handleSyncSingle}
      />

      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-[#0b1c2c] text-white px-4 py-3 rounded-xl shadow-2xl border border-teal-500/30 text-[13.5px] font-medium animate-in fade-in">
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-[#2dd4bf] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
