self.addEventListener("push", e => e.waitUntil(self.registration.showNotification("PulseLink", { body: e.data?.json().body })));
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(clients.openWindow("/inbox")); });
