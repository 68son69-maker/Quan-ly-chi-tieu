// Service worker v3: MANG TRUOC (luon lay ban moi nhat khi co mang), mat mang moi dung ban luu.
// Truoc day "uu tien cache" nen sua code xong phai mo app 2 lan moi thay ban moi.
const CACHE_NAME = 'chi-tieu-v4-20261202181106';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/data.js',
  './js/app.js',
  './js/features.js',
  './icon-192.png',
  './icon-512.png'
];

// Cai dat: luu file vao cache. Bo qua HTTP cache de khong luu nham ban cu,
// va 1 file loi (vi du sai chu hoa/thuong) KHONG lam hong ca lan cai dat.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

// Kich hoat: xoa cache cu
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Lay du lieu: thu mang truoc (kiem tra ban moi), loi mang thi dung cache
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) =>
          hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)
        )
      )
  );
});
