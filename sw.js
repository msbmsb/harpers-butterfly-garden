/* ============================================================
   Harper's Butterfly Garden — Service Worker
   Saves the whole game on the device so it plays with no internet.

   - Install:  every image, song and script is saved up front.
   - Code:     network first (so updates show up right away when online),
               falling back to the saved copy when offline.
   - Pictures and sounds: saved copy first, since they rarely change.
   - Audio:    answers byte-range requests, which Safari requires.

   To force everyone to re-save everything, change VERSION below.
   New scenes only need adding to content.js; they are saved automatically.
   ============================================================ */

importScripts('content.js'); // defines CONTENT, including CONTENT.assets

const VERSION = 'v4';
const CACHE = `harpers-garden-${VERSION}`;

const CORE = [
  './',
  './index.html',
  './styles.css',
  './content.js',
  './studio.js',
  './weather.js',
  './nest.js',
  './game.js',
  './manifest.json',
];

const NETWORK_TIMEOUT_MS = 4000;

// ── Install: save everything ─────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // The code must save, or the install fails and is retried next visit.
    await cache.addAll(CORE);
    // Media is best effort. A flaky connection should not block an update,
    // and anything missed is saved the first time it is used.
    await Promise.allSettled(CONTENT.assets.map(url => cache.add(url)));
  })());
  self.skipWaiting();
});

// ── Activate: remove older saved copies ──────────────────────
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k.startsWith('harpers-garden-') && k !== CACHE)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

// ── Fetch ────────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // A copy of the game from before the switch to WebP art may still be open
  // on a tablet for one more launch. Hand it the WebP picture it is asking
  // for under the old .png name, so it never shows an empty background.
  const legacyArt = /^(.*\/images\/[^/]+)\.png$/.exec(url.pathname);
  if (legacyArt) {
    event.respondWith(cacheFirst(new Request(`${url.origin}${legacyArt[1]}.webp`)));
    return;
  }

  if (req.headers.has('range')) {
    event.respondWith(rangeResponse(req));
    return;
  }

  const isCode =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    /\.(html|js|css|json)$/.test(url.pathname);

  event.respondWith(isCode ? networkFirst(req) : cacheFirst(req));
});

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);

  // no-cache skips the browser's own copy so updates are never stale.
  const fromNetwork = fetch(req.url, { cache: 'no-cache' }).then(res => {
    if (res.ok) cache.put(req.url, res.clone());
    return res;
  });

  try {
    return await withTimeout(fromNetwork, NETWORK_TIMEOUT_MS);
  } catch (_) {
    const saved =
      (await cache.match(req.url, { ignoreSearch: true })) ||
      (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if (saved) return saved;
    return fromNetwork; // nothing saved yet: keep waiting on the network
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(req.url);
  if (saved) return saved;

  const res = await fetch(req);
  if (res.status === 200) cache.put(req.url, res.clone());
  return res;
}

// Audio elements ask for "bytes=0-" style slices. Safari will not play a
// file that answers with the whole thing, so cut the saved copy to size.
async function rangeResponse(req) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(req.url);
  if (!saved) return fetch(req); // not saved yet: let the network answer

  const blob = await saved.clone().blob();
  const size = blob.size;
  const match = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');

  let start = 0;
  let end = size - 1;
  if (match) {
    if (match[1] !== '') {
      start = parseInt(match[1], 10);
      if (match[2] !== '') end = parseInt(match[2], 10);
    } else if (match[2] !== '') {
      start = Math.max(0, size - parseInt(match[2], 10)); // "last N bytes"
    }
  }
  end = Math.min(end, size - 1);

  if (start > end || start >= size) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${size}` },
    });
  }

  return new Response(blob.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': saved.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
