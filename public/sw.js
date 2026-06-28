// Aurum service worker — app-shell offline + last-known data cache.
const CACHE = "aurum-v2";
const SHELL = ["/", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      ),
  );
  self.clients.claim();
});

// Web Push: a push message from the server (works even when the app is closed).
self.addEventListener("push", (event) => {
  let data = { title: "Aurum", body: "New alert", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    /* payload not JSON — keep defaults */
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.alertId ? `aurum-${data.alertId}` : "aurum-alert",
      data: { url: data.url || "/", alertId: data.alertId, endpoint: data.endpoint },
      actions: [
        { action: "view", title: "View chart" },
        { action: "snooze", title: "Snooze 1h" },
      ],
    }),
  );
});

function openApp(target) {
  return self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((list) => {
      for (const client of list) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow(target || "/");
    });
}

// Handle taps on the notification body and its action buttons.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const info = event.notification.data || {};

  if (event.action === "snooze" && info.alertId) {
    event.waitUntil(
      (async () => {
        // Tell any open client to snooze it (updates the on-device alert store).
        const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        for (const client of list) {
          client.postMessage({ type: "aurum-snooze", alertId: info.alertId, minutes: 60 });
        }
        // For background pushes, also snooze the server-side copy.
        if (info.endpoint) {
          await fetch("/api/push/snooze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: info.endpoint, alertId: info.alertId, minutes: 60 }),
          }).catch(() => {});
        }
      })(),
    );
    return;
  }

  // "view" action or a plain tap → focus/open the app.
  event.waitUntil(openApp(info.url));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API data (gold/macro): network-first, fall back to last cached response so
  // the trader still sees the last-known numbers offline.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Navigations: network-first, fall back to cached app shell.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/")),
    );
    return;
  }

  // Static assets: cache-first.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        }),
    ),
  );
});
