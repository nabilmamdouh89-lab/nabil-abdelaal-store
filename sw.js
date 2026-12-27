/* نبيل عبد العال — Service Worker
   - الصفحة نفسها: بتتفتح فورًا من الكاش، وبتتحدّث في الخلفية (الأسعار والمنتجات بتيجي من فايربيز مش من هنا)
   - الأصول الثابتة (خطوط/أيقونات/مانيفست/صور العروض): cache-first مع تحديث في الخلفية
   - صور المنتجات ليها كاش لوحدها (nabil-pimg) مش بنمسحها
   - أي طلب على نطاق تاني (فايربيز): شبكة فقط، من غير كاش */
const CACHE = "nabil-store-v2";
const IMG_CACHE = "nabil-pimg";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./fonts/cairo-arabic.woff2",
  "./fonts/cairo-latin.woff2",
  "./banners/offer-banner-1.webp",
  "./banners/offer-banner-2.webp",
  "./banners/offer-banner-3.webp",
  "./banners/offer-banner-4.webp",
  "./banners/offer-banner-5.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== IMG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function putInCache(req, res) {
  if (!res || !res.ok) return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // فايربيز وغيره: شبكة فقط

  const isDoc = req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html");

  if (isDoc) {
    // فتح فوري من الكاش + تحديث في الخلفية (اللي يظهر دلوقتي هو نفس النسخة أو أحدث بحاجة بسيطة)
    event.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req)
          .then((res) => { putInCache(req, res); return res; })
          .catch(() => hit || caches.match("./index.html"));
        return hit || net;
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => { putInCache(req, res); return res; })
        .catch(() => hit);
      return hit || network;
    })
  );
});
