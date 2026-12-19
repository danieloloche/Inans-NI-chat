/* inans Service Worker — build: __INANS_BUILD_ID__ */
const INANS_BUILD_ID = '__INANS_BUILD_ID__';
const INANS_BUILD_TAG = '__INANS_BUILD_TAG__';
const IS_STAMPED = INANS_BUILD_TAG.indexOf('INANS_BUILD_TAG') === -1;
const STATIC_CACHE = IS_STAMPED ? 'inans-static-' + INANS_BUILD_TAG : 'inans-static-v43';
const CONVERSATIONS_CACHE = 'inans-conversations-cache-v1';

// Only cache immutable brand icons — NEVER HTML, JS, CSS, or manifests.
const STATIC_ASSETS = [
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-192.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
];

const OFFLINE_HTML =
  '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>inans — Offline</title>' +
  '<style>body{font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#FAF8F5;color:#292524;text-align:center;padding:24px;}' +
  '.card{max-width:360px;width:100%;background:#fff;border:1px solid #e7e5e4;border-radius:20px;padding:32px 24px;box-shadow:0 8px 24px rgba(0,0,0,0.04);}' +
  '.dot{width:14px;height:14px;border-radius:9999px;background:#f97316;margin:0 auto 16px;}' +
  'h2{margin:0 0 8px;font-size:19px;font-weight:700;}p{margin:0 0 20px;font-size:14px;color:#57534e;line-height:1.5;}' +
  'button{background:#f97316;color:#fff;border:none;padding:11px 22px;border-radius:12px;font-size:14px;cursor:pointer;font-weight:600;}</style></head>' +
  '<body><div class="card"><div class="dot"></div><h2>You are offline</h2>' +
  '<p>Check your internet connection and tap retry to open the latest version of inans.</p>' +
  '<button onclick="window.location.reload()">Retry</button></div></body></html>';

async function purgeOutdatedCaches(includeActive) {
  const keys = await caches.keys();
  const stale = keys.filter((key) => {
    if (key.startsWith('inans-conversations')) return false;
    if (!includeActive && key === STATIC_CACHE) return false;
    return true;
  });
  await Promise.all(stale.map((key) => caches.delete(key).catch(() => false)));
  return stale.length;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => Promise.allSettled(STATIC_ASSETS.map((asset) => cache.add(asset))))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      let deletedCount = 0;
      try {
        deletedCount = await purgeOutdatedCaches(false);
      } catch {}

      try {
        await self.clients.claim();
      } catch {}

      // When upgrading from an older build (stale caches existed), navigate open
      // same-origin windows onto the fresh server build AFTER activate resolves
      // (awaiting win.navigate() inside event.waitUntil deadlocks the SW spec).
      if (deletedCount > 0) {
        let targets = [];
        try {
          const windows = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
          });
          targets = windows.filter(
            (win) =>
              win &&
              typeof win.navigate === 'function' &&
              win.url &&
              win.url.startsWith(self.location.origin)
          );
        } catch {}

        if (targets.length > 0) {
          setTimeout(() => {
            for (const win of targets) {
              try {
                const target = new URL(win.url);
                if (target.pathname === '/reset') continue;
                if (IS_STAMPED && target.searchParams.get('v') === INANS_BUILD_TAG) continue;
                target.searchParams.set('v', IS_STAMPED ? INANS_BUILD_TAG : String(Date.now()));
                win.navigate(target.toString()).catch(() => {});
              } catch {}
            }
          }, 50);
        }
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (event.data.type === 'PURGE_APP_CACHES') {
    event.waitUntil(purgeOutdatedCaches(true).catch(() => {}));
    return;
  }

  if (event.data.type === 'CACHE_CONVERSATIONS_SNAPSHOT' && event.data.payload) {
    const payload = event.data.payload;
    event.waitUntil(
      caches
        .open(CONVERSATIONS_CACHE)
        .then((cache) =>
          cache.put(
            '/api/offline/conversations',
            new Response(JSON.stringify(payload), {
              headers: {
                'Content-Type': 'application/json',
                'X-inans-Cached-At': payload.cachedAt || new Date().toISOString(),
                'X-inans-Build': INANS_BUILD_ID,
              },
            })
          )
        )
        .catch(() => {})
    );
    return;
  }

  if (event.data.type === 'GET_CACHED_CONVERSATIONS' && event.source) {
    event.waitUntil(
      caches
        .open(CONVERSATIONS_CACHE)
        .then((cache) => cache.match('/api/offline/conversations'))
        .then(async (response) => {
          if (response) {
            event.source.postMessage({
              type: 'CACHED_CONVERSATIONS_DATA',
              payload: await response.json(),
            });
          }
        })
        .catch(() => {})
    );
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Never intercept cross-origin requests or auth/proxy handler routes.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/__/')) {
    return;
  }

  // Offline conversation snapshot endpoint.
  if (url.pathname === '/api/offline/conversations') {
    event.respondWith(
      caches.open(CONVERSATIONS_CACHE).then(async (cache) => {
        const cached = await cache.match('/api/offline/conversations');
        if (cached) return cached;
        return new Response(JSON.stringify({ messages: [], cachedAt: null }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // Always bypass non-GET, APIs, sockets, SW/update files, dev paths, and explicit cache-busters.
  if (
    event.request.method !== 'GET' ||
    url.pathname.includes('/socket.io/') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname === '/sw.js' ||
    url.pathname === '/sw-cleanup.js' ||
    url.pathname === '/registerSW.js' ||
    url.pathname === '/build-meta.json' ||
    url.pathname === '/reset' ||
    url.searchParams.has('reset') ||
    url.searchParams.has('clean') ||
    url.searchParams.has('reload') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t')
  ) {
    return;
  }

  // Network-ONLY for navigations and HTML documents — never cache or serve stale HTML.
  if (
    event.request.mode === 'navigate' ||
    event.request.destination === 'document' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html')
  ) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: {
              'Content-Type': 'text/html; charset=UTF-8',
              'Cache-Control': 'no-store',
            },
          })
      )
    );
    return;
  }

  // Pass JS, CSS, bundled assets, manifests, and JSON directly to the network.
  if (
    url.pathname.startsWith('/assets/') ||
    event.request.destination === 'script' ||
    event.request.destination === 'style' ||
    /\.(?:js|mjs|css|map|webmanifest|json)$/i.test(url.pathname)
  ) {
    return;
  }

  // Cache-first with background refresh only for static icons/images.
  const isImageAsset =
    event.request.destination === 'image' ||
    /\.(?:png|jpe?g|svg|ico|webp|gif)$/i.test(url.pathname);
  if (!isImageAsset) {
    return;
  }

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) {
        fetch(event.request)
          .then((fresh) => {
            if (fresh && fresh.status === 200 && fresh.type === 'basic') {
              cache.put(event.request, fresh.clone()).catch(() => {});
            }
          })
          .catch(() => {});
        return cached;
      }

      try {
        const fresh = await fetch(event.request);
        if (fresh && fresh.status === 200 && fresh.type === 'basic') {
          cache.put(event.request, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })
  );
});
