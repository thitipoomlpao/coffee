self.addEventListener("push", (event) => {
  const { title, body, tag, url } = event.data.json();
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body,
      icon: "icon-192.png",
      tag,
      data: url,
      renotify: true,
      vibrate: [250, 200, 250, 200, 250],
    }),
    self.navigator.setAppBadge?.(1),
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow(event.notification.data || "./"))),
  );
});
