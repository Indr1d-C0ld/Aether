// Service worker minimale: cache dello shell per l'avvio offline della PWA.
// Il gioco resta online (WebSocket), ma l'interfaccia si apre anche senza rete.
// Gli indirizzi partono dall'ambito del service worker: il gioco può stare sotto un percorso (es. /aether/).
const CACHE = `aether-${new URL(self.location.href).searchParams.get("v") || "v4"}`;
const BASE = new URL(self.registration.scope).pathname;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, `${BASE}manifest.webmanifest`, `${BASE}icon.svg`])));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(BASE) || url.pathname === `${BASE}ws` || url.pathname === `${BASE}health`) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r ?? (e.request.mode === "navigate" ? caches.match(BASE) : undefined) ?? Response.error())),
  );
});

// Le notifiche (server/away.ts): arrivano solo a chi le ha attivate, quando non è collegato.
self.addEventListener("push", (e) => {
  let m = {};
  try {
    m = e.data.json();
  } catch {
    /* un messaggio illeggibile mostra comunque qualcosa: il browser lo pretende */
  }
  e.waitUntil(self.registration.showNotification(m.title || "AETHER", { body: m.body || "Il Reticolo ti chiama.", tag: m.tag || "aether", renotify: true, icon: `${BASE}art/icon-192.png`, badge: `${BASE}art/icon-192.png` }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => {
      const open = all.find((c) => new URL(c.url).pathname.startsWith(BASE));
      return open ? open.focus() : self.clients.openWindow(BASE);
    }),
  );
});
