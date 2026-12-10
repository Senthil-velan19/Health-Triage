/**
 * Multilingual Voice Alert Engine (3-Tier Offline-Ready TTS)
 * ----------------------------------------------------------
 * Tier 1: Native browser/OS Web Speech API voice matching the active language.
 * Tier 2: Local Next.js /api/tts MP3 audio fallback (cached in Cache API "edgetriage-tts-v1"
 *         so Tamil, Hindi, Spanish, French, and Swahili speak clearly on Windows Chrome
 *         and continue working offline once cached).
 * Tier 3: Guaranteed English OS-voice fallback if completely offline before any clip is cached.
 */

import { Locale } from "./i18n";

const TTS_CACHE_NAME = "edgetriage-tts-v1";

const SPEECH_LANG_MAP: Record<Locale, string> = {
  en: "en-US",
  ta: "ta-IN",
  es: "es-ES",
  fr: "fr-FR",
  hi: "hi-IN",
  sw: "sw-KE",
};

const VOICE_SCRIPTS: Record<
  Locale,
  {
    normal: (pct: number) => string;
    pneumonia: (pct: number) => string;
    baseNormal: string;
    basePneumonia: string;
  }
> = {
  en: {
    normal: (pct) => `Normal detected. Confidence ${pct} percent.`,
    pneumonia: (pct) => `Warning. Pneumonia detected. Confidence ${pct} percent.`,
    baseNormal: "Normal chest detected.",
    basePneumonia: "Warning. Pneumonia detected.",
  },
  ta: {
    normal: (pct) =>
      `சாதாரண நெஞ்சு எக்ஸ்ரே கண்டறியப்பட்டது. நம்பகத்தன்மை ${pct} சதவீதம்.`,
    pneumonia: (pct) =>
      `எச்சரிக்கை. நிமோனியா பாதிப்பு கண்டறியப்பட்டது. நம்பகத்தன்மை ${pct} சதவீதம்.`,
    baseNormal: "சாதாரண நெஞ்சு எக்ஸ்ரே கண்டறியப்பட்டது.",
    basePneumonia: "எச்சரிக்கை. நிமோனியா பாதிப்பு கண்டறியப்பட்டது.",
  },
  es: {
    normal: (pct) => `Normal detectado. Confianza del ${pct} por ciento.`,
    pneumonia: (pct) =>
      `Advertencia. Neumonía detectada. Confianza del ${pct} por ciento.`,
    baseNormal: "Radiografía normal detectada.",
    basePneumonia: "Advertencia. Neumonía detectada.",
  },
  fr: {
    normal: (pct) => `Normal détecté. Confiance de ${pct} pour cent.`,
    pneumonia: (pct) =>
      `Avertissement. Pneumonie détectée. Confiance de ${pct} pour cent.`,
    baseNormal: "Radiographie normale détectée.",
    basePneumonia: "Avertissement. Pneumonie détectée.",
  },
  hi: {
    normal: (pct) => `सामान्य परिणाम पाया गया। विश्वास स्तर ${pct} प्रतिशत।`,
    pneumonia: (pct) =>
      `चेतावनी। निमोनिया पाया गया। विश्वास स्तर ${pct} प्रतिशत।`,
    baseNormal: "सामान्य चेस्ट एक्स-रे पाया गया।",
    basePneumonia: "चेतावनी। निमोनिया पाया गया।",
  },
  sw: {
    normal: (pct) => `Hali ya kawaida imegunduliwa. Uhakika asilimia ${pct}.`,
    pneumonia: (pct) => `Onyo. Nimonia imegunduliwa. Uhakika asilimia ${pct}.`,
    baseNormal: "Hali ya kawaida imegunduliwa.",
    basePneumonia: "Onyo. Nimonia imegunduliwa.",
  },
};

// Tiny valid silent WAV used to unlock HTML5 Audio autoplay synchronously on click
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

// Module-level references prevent Chromium GC from killing utterances/audio mid-playback
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioObjectUrl: string | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
const speakingListeners = new Set<(speaking: boolean) => void>();

// Preload browser speech voices as soon as module initializes on client
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };
  loadVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
}

function notifySpeaking(speaking: boolean) {
  speakingListeners.forEach((cb) => cb(speaking));
}

export function subscribeSpeakingState(
  cb: (speaking: boolean) => void
): () => void {
  speakingListeners.add(cb);
  return () => {
    speakingListeners.delete(cb);
  };
}

function cleanupAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (activeAudioObjectUrl) {
    URL.revokeObjectURL(activeAudioObjectUrl);
    activeAudioObjectUrl = null;
  }
}

/**
 * Call synchronously inside a click handler BEFORE awaiting async ONNX inference.
 * Unlocks both SpeechSynthesis and HTML5 Audio autoplay policies in Chrome/Edge.
 */
export function unlockSpeechSynthesis() {
  if (typeof window === "undefined") return;

  if ("speechSynthesis" in window) {
    try {
      const synth = window.speechSynthesis;
      cachedVoices = synth.getVoices();
      synth.resume();
      if (!synth.speaking) {
        const primer = new SpeechSynthesisUtterance(" ");
        primer.volume = 0;
        primer.rate = 10;
        synth.speak(primer);
      }
    } catch {
      // ignore primer errors
    }
  }

  try {
    const audioPrimer = new Audio(SILENT_WAV_DATA_URI);
    audioPrimer.volume = 0;
    audioPrimer.play().catch(() => {});
  } catch {
    // ignore primer errors
  }
}

export function stopVoiceAlert() {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  activeUtterance = null;
  cleanupAudio();
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  notifySpeaking(false);
}

function findMatchingVoice(locale: Locale): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices =
    window.speechSynthesis.getVoices().length > 0
      ? window.speechSynthesis.getVoices()
      : cachedVoices;

  const langTag = (SPEECH_LANG_MAP[locale] || "en-US").toLowerCase();
  const langPrefix = langTag.split("-")[0];
  const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;

  const candidates = voices.filter((v) => {
    const vLang = v.lang.toLowerCase().replace("_", "-");
    const matches = vLang === langTag || vLang.startsWith(`${langPrefix}-`) || vLang === langPrefix;
    if (!matches) return false;
    // Skip remote-only browser voices when device is offline
    if (!isOnline && v.localService === false) return false;
    return true;
  });

  if (candidates.length === 0) return null;

  // Prefer exact locale tag match, then local voices for reliability
  return (
    candidates.find((v) => v.lang.toLowerCase().replace("_", "-") === langTag) ||
    candidates.find((v) => v.localService) ||
    candidates[0]
  );
}

async function fetchOrCacheTtsBlob(
  locale: Locale,
  text: string,
  baseText: string
): Promise<Blob | null> {
  const exactUrl = `/api/tts?lang=${encodeURIComponent(
    locale
  )}&text=${encodeURIComponent(text)}`;
  const baseUrl = `/api/tts?lang=${encodeURIComponent(
    locale
  )}&text=${encodeURIComponent(baseText)}`;

  // 1. Check Cache API first for instant offline/repeat playback
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const cache = await caches.open(TTS_CACHE_NAME);
      const cachedExact = await cache.match(exactUrl);
      if (cachedExact && cachedExact.ok) {
        return await cachedExact.blob();
      }
    } catch {
      // ignore cache read errors
    }
  }

  // 2. Fetch live MP3 from local Next.js /api/tts proxy if online
  try {
    const res = await fetch(exactUrl);
    if (res.ok) {
      const blob = await res.clone().blob();
      // Store exact clip + warm base clip for future offline scans with different confidence %
      if (typeof window !== "undefined" && "caches" in window) {
        caches
          .open(TTS_CACHE_NAME)
          .then(async (cache) => {
            await cache.put(exactUrl, res);
            const hasBase = await cache.match(baseUrl);
            if (!hasBase) {
              const baseRes = await fetch(baseUrl);
              if (baseRes.ok) {
                await cache.put(baseUrl, baseRes);
              }
            }
          })
          .catch(() => {});
      }
      return blob;
    }
  } catch {
    // Offline or upstream unreachable -> fall through to cached base clip
  }

  // 3. Offline fallback: check if we have a cached base diagnosis clip for this language
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const cache = await caches.open(TTS_CACHE_NAME);
      const cachedBase = await cache.match(baseUrl);
      if (cachedBase && cachedBase.ok) {
        return await cachedBase.blob();
      }
    } catch {
      // ignore
    }
  }

  return null;
}

async function playViaTtsProxy(
  label: "Pneumonia" | "Normal",
  confidence: number,
  locale: Locale
): Promise<boolean> {
  const pct = Math.round(confidence * 100);
  const scripts = VOICE_SCRIPTS[locale] || VOICE_SCRIPTS.en;
  const text =
    label === "Pneumonia" ? scripts.pneumonia(pct) : scripts.normal(pct);
  const baseText =
    label === "Pneumonia" ? scripts.basePneumonia : scripts.baseNormal;

  const blob = await fetchOrCacheTtsBlob(locale, text, baseText);
  if (!blob) return false;

  return new Promise<boolean>((resolve) => {
    cleanupAudio();
    const objUrl = URL.createObjectURL(blob);
    const audio = new Audio(objUrl);
    audio.volume = 1.0;

    activeAudio = audio;
    activeAudioObjectUrl = objUrl;

    audio.onplay = () => notifySpeaking(true);
    audio.onended = () => {
      if (activeAudio === audio) {
        cleanupAudio();
        notifySpeaking(false);
      }
    };
    audio.onerror = () => {
      if (activeAudio === audio) {
        cleanupAudio();
        notifySpeaking(false);
      }
      resolve(false);
    };

    notifySpeaking(true);
    audio
      .play()
      .then(() => resolve(true))
      .catch(() => {
        cleanupAudio();
        notifySpeaking(false);
        resolve(false);
      });
  });
}

function speakWithBrowserVoice(
  text: string,
  langTag: string,
  voice: SpeechSynthesisVoice | null,
  onFallback?: () => void
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onFallback?.();
    return;
  }

  const synth = window.speechSynthesis;
  const startSpeaking = () => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langTag;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => notifySpeaking(true);
    utterance.onend = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
        notifySpeaking(false);
      }
    };
    utterance.onerror = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
        notifySpeaking(false);
        onFallback?.();
      }
    };

    activeUtterance = utterance;
    synth.resume();
    notifySpeaking(true);
    synth.speak(utterance);
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      startSpeaking();
    }, 90);
  } else {
    startSpeaking();
  }
}

export function speakTriageDiagnosis(
  label: "Pneumonia" | "Normal",
  confidence: number,
  locale: Locale
): boolean {
  if (typeof window === "undefined") return false;

  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  cleanupAudio();

  const pct = Math.round(confidence * 100);
  const scripts = VOICE_SCRIPTS[locale] || VOICE_SCRIPTS.en;
  const text =
    label === "Pneumonia" ? scripts.pneumonia(pct) : scripts.normal(pct);
  const langTag = SPEECH_LANG_MAP[locale] || "en-US";

  // Tier 1: Native matching OS/browser voice
  const matchedVoice = findMatchingVoice(locale);
  if (matchedVoice) {
    speakWithBrowserVoice(text, langTag, matchedVoice, () => {
      // If native voice errors out, seamlessly try Tier 2 MP3 TTS
      playViaTtsProxy(label, confidence, locale).catch(() => {});
    });
    return true;
  }

  // Tier 2: Local Next.js /api/tts MP3 audio (with Cache API offline storage)
  playViaTtsProxy(label, confidence, locale).then((played) => {
    if (!played && locale !== "en") {
      // Tier 3: Guaranteed offline fallback so clinician never gets dead silence
      const enText =
        label === "Pneumonia"
          ? VOICE_SCRIPTS.en.pneumonia(pct)
          : VOICE_SCRIPTS.en.normal(pct);
      const enVoice = findMatchingVoice("en");
      speakWithBrowserVoice(enText, "en-US", enVoice);
    }
  });

  return true;
}
