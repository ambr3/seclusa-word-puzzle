/*
 * Seclusa app service worker — offline-first, zero third-party contact.
 *
 * Copy as-is and bump VERSION when you change anything it lists. That string
 * is the whole cache-invalidation mechanism: the cache is named after it, and a
 * new name means a new cache, and the old one is deleted on activation.
 *
 * Rename CACHE_PREFIX to something unique to this app (e.g. "seclusa-bp-").
 * The Cache API is origin-wide, so a shared prefix lets one app delete another
 * app's shell on activate.
 *
 * Design constraints this file encodes, each of which is a bug otherwise:
 *
 *   - GET only. Intercepting a POST and replaying it from cache is how you turn a
 *     failed write into a silent one.
 *   - Same-origin only. Anything cross-origin passes straight through, so a bug here
 *     can never become a data leak to another origin.
 *   - Bounded by name, and only its own cache. Bare `caches.match()` searches every
 *     cache on the origin, which is how one app ends up serving another app's
 *     offline.html under a URL that looks right.
 *   - Queries are not cacheable unless we made them. See cacheable().
 *   - Shell assets are network-first (like navigations). Cache-first JS/CSS plus
 *     SRI on a fresh index.html is how a deploy bricks returning visitors until
 *     they hard-reload: new hashes, old bytes.
 */

const VERSION = "0.6.2";
const CACHE_PREFIX = "seclusa-word-puzzle-";
const CACHE = `${CACHE_PREFIX}v${VERSION}`;

const PRECACHE = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./LICENSE",
  "./static/css/seclusa-base.css",
  "./static/css/app.css",
  "./static/css/skin.css",
  "./static/js/theme-boot.js",
  "./static/js/store.js",
  "./static/js/words.js",
  "./static/js/dict.js",
  "./static/js/puzzle-logic.js",
  "./static/js/puzzle.js",
  "./static/js/clues-nature.js",
  "./static/js/clues-world.js",
  "./static/js/clues-life.js",
  "./static/js/crossword-logic.js",
  "./static/js/crossword.js",
  "./static/js/fx.js",
  "./static/js/fit.js",
  "./static/js/app.js",
  "./static/img/poster-puzzle.svg",
  "./static/img/poster-scrabble.svg",
  "./static/img/poster-blanks.svg",
  "./static/img/poster-crossword.svg",
  "./icons/icon.svg",
  "./icons/boot-logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
];

/**
 * Whether a URL may be written to the cache at all.
 *
 * Entries are keyed on the whole request, query string included, and the only
 * eviction is a cache-*name* change when VERSION moves. So every distinct
 * query is a distinct entry that nothing ever reclaims. Any origin answers 200
 * for `/?anything`, which means ordinary links carrying junk parameters grow a
 * visitor's storage without bound — caused entirely by someone else, on an
 * app whose whole point is keeping data on the device.
 *
 * Only the two shapes this app actually emits are kept: no query, and the `?v=`
 * stamp for cache-busting. `URL.search` includes the leading `?`. Everything
 * else is served from the network and never written down.
 */
function cacheable(url) {
  return url.search === "" || /^\?v=[0-9][\d.]*$/.test(url.search);
}

/**
 * Registration scope, not merely same-origin. GitHub Pages hosts every
 * Seclusa app on one origin; this worker must not see a sibling app's URLs.
 */
function inScope(url) {
  try {
    var scopeUrl = new URL(self.registration.scope);
    if (url.origin !== scopeUrl.origin) return false;
    var scopePath = scopeUrl.pathname;
    if (scopePath.charAt(scopePath.length - 1) !== "/") scopePath += "/";
    return url.pathname === scopePath.slice(0, -1) || url.pathname.startsWith(scopePath);
  } catch (err) {
    return false;
  }
}

/**
 * HTML asks for shell files as `file.js?v=N`. Precache stores them with no
 * query. Exact match first (a live fetch already stored the stamped URL);
 * otherwise the unstamped precache entry, and only for a `?v=` stamp.
 */
async function matchCached(cache, request) {
  var hit = await cache.match(request);
  if (hit) return hit;
  var url = new URL(request.url);
  if (!/^\?v=[0-9][\d.]*$/.test(url.search)) return undefined;
  url.search = "";
  return cache.match(url.href);
}

function acceptableBody(url, response, isNavigate) {
  var ct = "";
  try { ct = (response.headers.get("content-type") || "").toLowerCase(); } catch (err) { ct = ""; }
  if (!ct) return true;
  var path = url.pathname;
  if (isNavigate || /\.html?$/.test(path) || path.endsWith("/")) {
    return ct.indexOf("text/html") !== -1;
  }
  if (path.endsWith(".js")) return ct.indexOf("javascript") !== -1;
  if (path.endsWith(".css")) return ct.indexOf("text/css") !== -1;
  if (path.endsWith(".svg")) return ct.indexOf("svg") !== -1;
  if (/\.(png|webp|gif|jpe?g|ico)$/.test(path)) return ct.indexOf("image/") !== -1;
  if (path.endsWith(".json")) return ct.indexOf("json") !== -1;
  return true;
}

/**
 * The cached shell, from this worker's own cache only.
 *
 * A bare `caches.match()` searches every cache on the origin, which is how
 * one app ends up serving another app's offline.html under a URL that looks
 * right. The cache is opened by name for the same reason.
 */
async function cachedShell(request) {
  const cache = await caches.open(CACHE);
  const home = await cache.match("./index.html") || await cache.match("./");
  if (request.mode === "navigate" && home) return home;
  const hit = await cache.match(request);
  if (hit) return hit;
  const stamped = await matchCached(cache, request);
  if (stamped) return stamped;
  if (home) return home;
  return (await cache.match("./offline.html")) || Response.error();
}

const REQUIRED = [
  "./index.html",
  "./offline.html",
  "./static/css/seclusa-base.css",
  "./static/css/app.css",
  "./static/css/skin.css",
  "./static/js/theme-boot.js",
  "./static/js/store.js",
  "./static/js/words.js",
  "./static/js/dict.js",
  "./static/js/puzzle-logic.js",
  "./static/js/puzzle.js",
  "./static/js/clues-nature.js",
  "./static/js/clues-world.js",
  "./static/js/clues-life.js",
  "./static/js/crossword-logic.js",
  "./static/js/crossword.js",
  "./static/js/fx.js",
  "./static/js/fit.js",
  "./static/js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // One at a time, not addAll: a single 404 in an all-or-nothing call leaves an
      // empty cache that still has the right name, which is indistinguishable from a
      // healthy one until the user is offline.
      await Promise.allSettled(
        PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" })))
      );
      // Allsettled alone still lets an install with every file missing succeed and
      // leave an empty shell behind. Refuse instead, so the browser retries the
      // install on the next visit rather than activating a blank offline app.
      for (const url of REQUIRED) {
        if (!(await cache.match(url))) {
          await caches.delete(CACHE);
          throw new Error("precache incomplete: " + url);
        }
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Scoped by our own prefix. A bare `caches.delete` loop across the whole
      // origin takes out every other app hosted alongside this one.
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try { url = new URL(request.url); } catch (err) { return; }
  if (!inScope(url)) return;

  // Navigations and same-scope assets: network first. A deploy must not be
  // shadowed by stale JS/CSS. Offline, a `?v=` request falls back to the
  // unstamped precache entry (see matchCached).
  event.respondWith(
    fetch(request)
      .then((response) => {
        const navigate = request.mode === "navigate";
        // status, not ok: ok is also true for 206, which Cache.put rejects
        // outright. type === "basic" keeps opaque/cross-origin noise out.
        // Content-type must match the path so a captive-portal HTML page
        // cannot be stored as app.js.
        if (
          response &&
          response.status === 200 &&
          response.type === "basic" &&
          cacheable(url) &&
          acceptableBody(url, response, navigate)
        ) {
          const copy = response.clone();
          // waitUntil, not fire-and-forget: once respondWith settles the worker
          // may be terminated, so an unwaited put can simply be lost — and a
          // page that loaded fine online is then missing from the offline copy.
          event.waitUntil(
            caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {})
          );
          return response;
        }
        return caches.open(CACHE).then(async (cache) => {
          const hit = await matchCached(cache, request);
          if (hit) return hit;
          if (navigate) return cachedShell(request);
          return response;
        });
      })
      .catch(async () => {
        try {
          if (request.mode === "navigate") return await cachedShell(request);
          const cache = await caches.open(CACHE);
          const hit = await matchCached(cache, request);
          return hit || Response.error();
        } catch (err) {
          return Response.error();
        }
      })
  );
});
