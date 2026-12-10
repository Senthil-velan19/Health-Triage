/**
 * EdgeTriage Offline-First PWA Service Worker
 * -------------------------------------------
 * Caching architecture:
 * - edgetriage-shell-v1: App shell (/), manifest, icons, Next.js static bundles, fonts
 * - edgetriage-ml-v1:    INT8 ONNX model (/model_quantized.onnx) & ONNX Runtime WASM binaries (/wasm/*)
 *
 * Separating the ML cache ensures app UI updates never force rural clinics
 * to re-download the ~5.6 MB MobileViT model or WASM runtime over 2G links.
 */

const SHELL_CACHE = "edgetriage-shell-v4";
const ML_CACHE = "edgetriage-ml-v1";
const TTS_CACHE = "edgetriage-tts-v1";
const VALID_CACHES = new Set([SHELL_CACHE, ML_CACHE, TTS_CACHE]);

const CORE_SHELL_URLS = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon.svg",
  "/samples/xray-normal.jpg",
  "/samples/xray-pneumonia.jpg",
];

const CORE_ML_URLS = [
  "/model_quantized.onnx",
];

function isMlAsset(pathname) {
  return (
    pathname === "/model_quantized.onnx" ||
    pathname.startsWith("/wasm/") ||
    pathname.endsWith(".onnx") ||
    pathname.endsWith(".wasm")
  );
}

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/favicon.ico" ||
    /\.(?:js|mjs|css|svg|png|jpg|jpeg|webp|woff2?)$/i.test(pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      await Promise.allSettled(
        CORE_SHELL_URLS.map((url) =>
          shellCache.add(new Request(url, { cache: "reload" }))
        )
      );

      const mlCache = await caches.open(ML_CACHE);
      await Promise.allSettled(
        CORE_ML_URLS.map(async (url) => {
          const existing = await mlCache.match(url);
          if (!existing) {
            await mlCache.add(new Request(url));
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (!VALID_CACHES.has(key)) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin HTTP(S) requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // Cache-First for multilingual TTS audio clips (/api/tts) so spoken alerts work offline
  if (url.pathname === "/api/tts" && request.method === "GET") {
    event.respondWith(
      (async () => {
        const ttsCache = await caches.open(TTS_CACHE);
        const cached = await ttsCache.match(request);
        if (cached) {
          return cached;
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            ttsCache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          return new Response("", { status: 503 });
        }
      })()
    );
    return;
  }

  // Never intercept other API routes (let offline queue detect real network errors)
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Handle HEAD checks for cached ML assets (e.g. HEAD /model_quantized.onnx when offline)
  if (request.method === "HEAD" && isMlAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const mlCache = await caches.open(ML_CACHE);
        const cached = await mlCache.match(url.pathname);
        if (cached) {
          return new Response(null, {
            status: 200,
            statusText: "OK",
            headers: cached.headers,
          });
        }
        return fetch(request);
      })()
    );
    return;
  }

  if (request.method !== "GET") {
    return;
  }

  // 1. ML Model & WASM binaries -> Cache-First (immutable heavy binaries)
  if (isMlAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const mlCache = await caches.open(ML_CACHE);
        const cached = await mlCache.match(request);
        if (cached) {
          return cached;
        }
        const response = await fetch(request);
        if (response && response.ok) {
          mlCache.put(request, response.clone());
        }
        return response;
      })()
    );
    return;
  }

  // 2. Page navigations -> Network-First with Offline App-Shell Fallback
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            shellCache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cachedPage =
            (await shellCache.match(request)) || (await shellCache.match("/"));
          if (cachedPage) {
            return cachedPage;
          }
          return new Response(
            "EdgeTriage is offline and no cached page was found. Reconnect once to initialize offline cache.",
            { status: 503, headers: { "Content-Type": "text/plain" } }
          );
        }
      })()
    );
    return;
  }

  // 3. Static JS/CSS/icons/fonts -> Network-First with Offline Cache Fallback
  // Ensures dev reloads & new deployments never serve stale JS chunks while still working 100% offline.
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            shellCache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cached = await shellCache.match(request);
          if (cached) {
            return cached;
          }
          return new Response("", { status: 504 });
        }
      })()
    );
  }
});

async function getCacheStatus() {
  const mlCache = await caches.open(ML_CACHE);
  const shellCache = await caches.open(SHELL_CACHE);

  const mlKeys = await mlCache.keys();
  const shellKeys = await shellCache.keys();

  const modelCached = Boolean(await mlCache.match("/model_quantized.onnx"));
  const wasmCount = mlKeys.filter((req) =>
    new URL(req.url).pathname.startsWith("/wasm/")
  ).length;

  return {
    modelCached,
    wasmCount,
    shellCount: shellKeys.length,
    mlCount: mlKeys.length,
  };
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (data.type === "GET_CACHE_STATUS") {
    event.waitUntil(
      getCacheStatus().then((status) => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage(status);
        } else if (event.source) {
          event.source.postMessage({ type: "CACHE_STATUS", payload: status });
        }
      })
    );
    return;
  }

  if (data.type === "WARM_ML_CACHE") {
    event.waitUntil(
      (async () => {
        const mlCache = await caches.open(ML_CACHE);
        const existing = await mlCache.match("/model_quantized.onnx");
        if (!existing) {
          await mlCache.add(new Request("/model_quantized.onnx"));
        }
        const status = await getCacheStatus();
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage(status);
        } else if (event.source) {
          event.source.postMessage({ type: "CACHE_STATUS", payload: status });
        }
      })()
    );
  }
});

/**
 * Background Sync API handler ("edgetriage-auto-sync"):
 * Automatically flushes pending IndexedDB triage packets when the OS/browser
 * regains connectivity — even if the clinic app tab is in the background.
 */
function openClinicalDbFromSw() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("EdgeTriageClinicalDB", 1);
    req.onerror = () => reject(new Error("SW failed to open EdgeTriageClinicalDB"));
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("triageRecords")) {
        db.createObjectStore("triageRecords", { keyPath: "id" });
      }
    };
  });
}

async function flushPendingRecordsInSw() {
  const db = await openClinicalDbFromSw();
  const records = await new Promise((resolve, reject) => {
    const tx = db.transaction("triageRecords", "readonly");
    const req = tx.objectStore("triageRecords").getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  const pending = records
    .filter((r) => r && r.status !== "synced")
    .sort((a, b) => a.createdAt - b.createdAt);

  let syncedCount = 0;
  for (const rec of pending) {
    try {
      const res = await fetch("/api/transmit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packet: rec.packet }),
      });
      const data = await res.json();
      if (res.ok && data.status === "TRANSMITTED") {
        const updated = {
          ...rec,
          status: "synced",
          syncedAt: Date.now(),
          gatewayMessageId: data.gatewayMessageId,
          attempts: (rec.attempts || 0) + (data.networkAttempts || 1),
          lastLogs: data.logs || [],
        };
        await new Promise((resolve, reject) => {
          const tx = db.transaction("triageRecords", "readwrite");
          const putReq = tx.objectStore("triageRecords").put(updated);
          putReq.onsuccess = () => resolve();
          putReq.onerror = () => reject(putReq.error);
        });
        syncedCount++;
      }
    } catch {
      // Leave pending for next automatic retry
    }
  }

  if (syncedCount > 0) {
    const allClients = await self.clients.matchAll({ includeUncontrolled: true });
    for (const client of allClients) {
      client.postMessage({ type: "SW_SYNC_COMPLETE", syncedCount });
    }
  }
}

self.addEventListener("sync", (event) => {
  if (event.tag === "edgetriage-auto-sync") {
    event.waitUntil(flushPendingRecordsInSw());
  }
});
