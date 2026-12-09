// Generated into public/sw.js by prepare-assets.mjs. Public content only.
const CACHE_NAME = "random-stuff-8e97f296e067";
const BUILD_ASSETS = ["/_next/static/chunks/01q1iolxqccq4.js","/_next/static/chunks/04ljcxy2wngjf.js","/_next/static/chunks/0bxqkkbex61m3.css","/_next/static/chunks/0cz1d0mv5g_q7.js","/_next/static/chunks/0deb9ozne9tvg.js","/_next/static/chunks/0uqs7wdjhvk5s.js","/_next/static/chunks/11o2bmdm2d42x.js","/_next/static/chunks/12_71ioawy1-d.js","/_next/static/chunks/14undq0_raf6j.js","/_next/static/chunks/1sy67-hhfozei.js","/_next/static/chunks/1x_s654kynv2b.js","/_next/static/chunks/2-ue40fbvxqhl.js","/_next/static/chunks/2c_mxzjy2puxq.js","/_next/static/chunks/2cbp_cjyh6y3i.js","/_next/static/chunks/2e-ylc4-g6fmc.js","/_next/static/chunks/2tgpdtu_4-emo.js","/_next/static/chunks/2v2ghchh87t2q.js","/_next/static/chunks/309sxabht6773.js","/_next/static/chunks/31r1mlm7oxtix.js","/_next/static/chunks/3i6qoj6j6x9v4.js","/_next/static/chunks/3is_53unp1d_6.js","/_next/static/chunks/3kbt6c-2_7vke.js","/_next/static/chunks/3kd0gwfm-w7nu.js","/_next/static/chunks/3lgsomiwqoiaq.js","/_next/static/chunks/3nnq5c9-a9cnm.js","/_next/static/chunks/41efp9iov8s-e.js","/_next/static/chunks/turbopack-27u243h3tbor7.js","/_next/static/media/0bd866694792eeb1-s.2rv_b6cm3-gtx.woff2","/_next/static/media/0da49ec1e3219fd9-s.3zotsfp0tx4qj.woff2","/_next/static/media/22bc6ebae07d77f5-s.27riv1g955cgo.woff2","/_next/static/media/258bd0ab5fdd762a-s.2f7nqdagzwx2-.woff2","/_next/static/media/2d02cc93ce2ddd98-s.1zs3uer5h3r8e.woff2","/_next/static/media/3679aa72a9b9035f-s.p.0h6ig86gwutp4.woff2","/_next/static/media/3d3978563ae3a09d-s.0l8w208wxq0b6.woff2","/_next/static/media/449ca871b3feda0d-s.40cuxcnm0oaf2.woff2","/_next/static/media/44e0cb21b0d052b7-s.0bp8oijd_gu96.woff2","/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2","/_next/static/media/5f7025a340c0f0da-s.p.27fa3ydrbgk29.woff2","/_next/static/media/7c52e903be9475d0-s.374pt361uf0i1.woff2","/_next/static/media/954d21e04331b2ae-s.0vfdmo25voy_0.woff2","/_next/static/media/9980bffaf04dae80-s.09difdiezbn92.woff2","/_next/static/media/99a2019bdfa8519b-s.176arc174-8zp.woff2","/_next/static/media/c40ab104e8736d09-s.40nt-n84502dc.woff2","/_next/static/media/cfe9c2fe62ba3ef4-s.32x6y39z_3rlw.woff2","/_next/static/media/e835da02aa0103b3-s.p.3gzquc588wbg4.woff2","/_next/static/media/ec33ee2db8337cf3-s.3fktc8x8zr9e8.woff2","/_next/static/media/f9cd5a77d065db98-s.1fby2rem9ngyr.woff2","/_next/static/media/fdb22df95c69d750-s.43yn3v1dnm71_.woff2"];
const PRECACHE_URLS = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icon.png",
  ...BUILD_ASSETS,
];
const MAX_ENTRIES = 160;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith("random-stuff-") && n !== CACHE_NAME)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
const openCache = () => caches.open(CACHE_NAME).catch(() => null);
async function fetchAndCache(request, cache) {
  const response = await fetch(request);
  if (cache && response.ok && response.type === "basic")
    try {
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      let excess = keys.length - MAX_ENTRIES;
      for (const key of keys)
        if (excess > 0 && !PRECACHE_URLS.includes(new URL(key.url).pathname)) {
          await cache.delete(key);
          excess--;
        }
    } catch {}
  return response;
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    request.headers.has("RSC") ||
    url.searchParams.has("_rsc")
  )
    return;
  if (request.mode === "navigate") {
    // Canonicalize root query variants to one offline shell; never serve it as another page.
    const key = url.pathname === "/" ? "/" : url.pathname;
    event.respondWith(
      (async () => {
        const cache = await openCache();
        try {
          return await fetchAndCache(
            request,
            key === "/" && url.search ? null : cache,
          );
        } catch {
          return (
            (await cache?.match(key)) ||
            (await cache?.match("/offline")) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/tool-icons/")
  ) {
    event.respondWith(
      (async () => {
        const cache = await openCache();
        return (await cache?.match(request)) || fetchAndCache(request, cache);
      })(),
    );
    return;
  }
  if (
    !PRECACHE_URLS.includes(url.pathname) &&
    !url.pathname.startsWith("/app-icons/") &&
    !url.pathname.startsWith("/parallax/")
  )
    return;
  const cachePromise = openCache();
  const refresh = cachePromise.then((cache) => fetchAndCache(request, cache));
  event.waitUntil(refresh.catch(() => {}));
  event.respondWith(
    (async () => (await (await cachePromise)?.match(request)) || refresh)(),
  );
});
