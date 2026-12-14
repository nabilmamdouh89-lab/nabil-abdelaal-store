/* service worker بسيط لصفحة المناديب: يخلي الصفحة تتثبت كتطبيق ويشتغل أوفلاين لو النت قطع */
const CACHE = "nabil-courier-v1";
const SHELL = ["./delivery.html", "./delivery-manifest.json", "./delivery-icon-192.png", "./delivery-icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // بيانات فايربيز ماتتخزنش في الكاش
  if (url.hostname.indexOf("firebaseio.com") >= 0 || url.hostname.indexOf("googleapis.com") >= 0) return;
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./delivery.html")))
  );
});
