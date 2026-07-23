/* VideoMatch web push service worker */

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      // If any tab is open, Echo delivers the in-app event and the page can
      // show a local system notification when the user is away from that tab.
      // Skip the push UI to avoid duplicate OS banners.
      const openClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      if (openClients.length > 0) {
        return;
      }

      let payload = {};
      try {
        payload = event.data ? event.data.json() : {};
      } catch {
        payload = {
          title: "VideoMatch",
          body: event.data ? event.data.text() : "",
        };
      }

      const title = payload.title || "VideoMatch";
      const options = {
        body: payload.body || "",
        icon: payload.icon || "/icon-192.png",
        badge: payload.badge || "/icon-192.png",
        tag: payload.tag || undefined,
        data: payload.data || {},
        renotify: !!payload.tag,
      };

      await self.registration.showNotification(title, options);
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl =
    (event.notification.data && event.notification.data.url) || "/";
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        if (!("focus" in client)) continue;
        // Prefer an existing same-origin tab, then navigate it.
        if (client.url.startsWith(self.location.origin)) {
          await client.focus();
          if ("navigate" in client && typeof client.navigate === "function") {
            try {
              await client.navigate(targetUrl);
              return;
            } catch {
              // Fall through to openWindow if navigate isn't allowed.
            }
          }
          // Older clients: post a message so the page can route.
          client.postMessage({ type: "notification-click", url: targetUrl });
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })(),
  );
});
