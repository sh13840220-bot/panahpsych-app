self.addEventListener('push', (event) => {
  let payload = { title: 'پنل درمانگران پناه', body: 'اعلان جدیدی دارید.', url: '/' };
  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || 'پنل درمانگران پناه', {
      body: payload.body || '',
      icon: self.location.hostname === 'admin.panahpsych.ir' ? '/owner-icon.png' : '/assets/images/panah_logo_light.webp',
      tag: payload.tag || undefined,
      dir: 'rtl',
      lang: 'fa',
      data: { url: payload.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let targetUrl = self.location.origin + '/';
  try {
    const url = new URL(event.notification.data?.url || '/', self.location.origin);
    if (url.origin === self.location.origin) targetUrl = url.href;
  } catch { /* Fall back to the same origin. */ }
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client && new URL(client.url).origin === self.location.origin) {
          if (client.url === targetUrl) return client.focus();
          if ('navigate' in client && targetUrl) {
            return client.navigate(targetUrl).then(next => (next || client).focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
