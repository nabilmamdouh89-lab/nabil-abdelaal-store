/* إدارة محلات نبيل عبد العال — Service Worker خاص باللوحة فقط
   النطاق: admin.html (مش بيمس صفحة المتجر ولا الـ SW بتاعها)
   - admin.html: بيتجاب من الشبكة كل مرة بـ no-store (بيتخطّى كاش المتصفح وكاش النت)
     عشان أي تحديث ينزل يبان من أول فتحة، من غير ريستارت ولا مسح كاش
   - لو الشبكة فشلت: آخر نسخة محفوظة في الكاش (وضع أوفلاين بس)
   - أيقونات/مانيفست الإدارة: cache-first
   - أي طلب خارج الموقع (فايربيز): شبكة فقط */
const CACHE = "nabil-admin-v3";
const SHELL = [
  "./admin.html",
  "./admin-manifest.json",
  "./admin-192.png",
  "./admin-512.png",
  "./admin-maskable-512.png"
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// الطلبات اللي لازم تتجاب من الشبكة دايمًا من غير أي كاش
function freshFetch(url) {
  return fetch(new Request(url, { cache: "no-store", credentials: "same-origin" }));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const isDoc = req.mode === "navigate" || url.pathname.endsWith("/admin.html");

  if (isDoc) {
    event.respondWith(
      freshFetch(req.url)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("./admin.html", copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./admin.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
