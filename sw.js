const CACHE_NAME = 'london-ledger-v12';
const ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload', credentials: 'same-origin' })).then((resp) => {
            if (resp && resp.ok) return cache.put(url, resp);
          })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = req.url;

  // Google Apps Script API、sw.js 本身、跨網域或非 GET 請求永遠走網路，不快取
  if (req.method !== 'GET' || url.includes('script.google.com') || url.includes('/sw.js')) {
    return;
  }
  try {
    if (new URL(url).origin !== self.location.origin) return;
  } catch {
    return;
  }

  const isHtml = req.mode === 'navigate' || url.endsWith('/') || url.includes('index.html');

  // 網路優先（略過瀏覽器 HTTP 快取）+ 離線／逾時自動退回快取
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), isHtml ? 3000 : 4000) : null;

      try {
        const freshReq = new Request(req.url, {
          cache: 'no-store',
          credentials: 'same-origin',
          signal: controller ? controller.signal : undefined
        });
        const networkResp = await fetch(freshReq);
        if (timer) clearTimeout(timer);

        if (networkResp && networkResp.status === 200) {
          cache.put(req, networkResp.clone()).catch(() => {});
          if (isHtml) {
            cache.put('./index.html', networkResp.clone()).catch(() => {});
            cache.put('./', networkResp.clone()).catch(() => {});
          }
          return networkResp;
        }
        const fallback = (await cache.match(req)) || (isHtml ? (await cache.match('./index.html')) || (await cache.match('./')) : undefined);
        return fallback || networkResp;
      } catch {
        if (timer) clearTimeout(timer);
        const cached = (await cache.match(req)) || (isHtml ? (await cache.match('./index.html')) || (await cache.match('./')) : undefined);
        return cached || Response.error();
      }
    })()
  );
});
