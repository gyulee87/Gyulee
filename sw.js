/* 이루리 비서실 서비스 워커 — 앱 셸 캐시 + 현황판 네트워크 우선 */
const VERSION = "irury-office-v3";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/nani-desk-banner.webp",
  "./assets/icon-192.png",
  "./assets/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // jsonstorage · ntfy 는 건드리지 않는다

  /* 현황판 데이터와 페이지: 네트워크 우선, 실패하면 캐시 */
  const networkFirst = url.pathname.endsWith("/data/status.json") ||
    req.mode === "navigate" ||
    url.pathname.endsWith("/index.html");

  if (networkFirst) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  /* 이미지·아이콘: 캐시 우선 + 백그라운드 갱신 */
  event.respondWith(
    caches.match(req).then((hit) => {
      const fetching = fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => hit);
      return hit || fetching;
    })
  );
});
