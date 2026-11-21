/* LankaMarket service worker: shows push notifications and opens the right page when one is tapped. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function safePath(u) {
  return typeof u === "string" && u.startsWith("/") && !u.startsWith("//") ? u : "/notifications";
}

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: "LankaMarket", body: event.data ? event.data.text() : "" }; }

  event.waitUntil((async () => {
    // If the site is open and visible, the in-app bell already updates live, so don't show a duplicate.
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (open.some((c) => c.visibilityState === "visible")) return;

    await self.registration.showNotification(String(data.title || "LankaMarket").slice(0, 120), {
      body: String(data.body || "").slice(0, 200),
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-72.png",
      tag: data.id ? String(data.id) : undefined,
      data: { url: safePath(data.url) },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(safePath(event.notification.data && event.notification.data.url), self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.location.origin) && "focus" in c) {
        await c.focus();
        if ("navigate" in c) { try { await c.navigate(url); } catch (e) { /* ignore */ } }
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
