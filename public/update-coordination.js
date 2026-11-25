/* global self */
self.addEventListener("message", (event) => {
  if (event.data?.type !== "WORKOUTS_CHECK_UPDATE_CLIENTS" || !event.ports[0] || !event.source?.id) return;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    const otherClients = clients.some((client) => client.id !== event.source.id && client.url.startsWith(self.registration.scope));
    event.ports[0].postMessage({ otherClients });
  }).catch(() => event.ports[0].postMessage({ unavailable: true })));
});
