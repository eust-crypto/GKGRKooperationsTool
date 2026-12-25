// Minimaler Service Worker: macht die App installierbar. Netzwerk zuerst, damit Updates sofort ankommen.
const CACHE = 'kt-v200';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // M259/M261: Netz zuerst; antwortet das Netz nicht in 4 s (oder gar nicht), kommt die App aus dem Speicher
  const net = fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  });
  e.respondWith(new Promise(done => {
    let fertig = false;
    const ende = x => { if (!fertig && x) { fertig = true; done(x); } };
    const t = setTimeout(() => caches.match(r).then(ende), 4000);
    net.then(res => { clearTimeout(t); ende(res); })
       .catch(() => { clearTimeout(t); caches.match(r).then(c => ende(c || Response.error())); });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  // M276: Sammel-Hinweis kommt leise und setzt (iPhone, PC) die Zahl am App-Symbol
  const n = Number(d.count) || 0;
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'KooperationsTool', {
      body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, silent: d.silent === true, data: { url: './' }
    }),
    n && self.navigator.setAppBadge ? self.navigator.setAppBadge(n).catch(() => {}) : null
  ]));
});
