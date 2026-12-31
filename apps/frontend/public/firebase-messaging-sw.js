globalThis.importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
globalThis.importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

const serializedConfig = new URL(self.location.href).searchParams.get("config");
if (serializedConfig) {
  globalThis.firebase.initializeApp(JSON.parse(serializedConfig));
  const messaging = globalThis.firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const notification = payload.notification ?? {};
    const data = payload.data ?? {};
    return self.registration.showNotification(notification.title ?? "Sport Sync", {
      body: notification.body ?? "Bạn có thông báo mới.",
      icon: notification.icon ?? "/favicon.ico",
      image: notification.image,
      tag: data.notificationId ?? undefined,
      data: { url: data.url ?? "/nguoi-choi/trung-tam-thong-bao" },
    });
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url ?? "/nguoi-choi/trung-tam-thong-bao", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) {
      await existing.navigate(target.href);
      await existing.focus();
    } else {
      await self.clients.openWindow(target.href);
    }
  })());
});
