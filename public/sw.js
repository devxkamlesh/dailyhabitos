// Service Worker for Push Notifications
// Daily Habit OS

self.addEventListener('push', (event) => {
  const data = event.data?.json() || {}
  
  const options = {
    body: data.body || 'New notification',
    icon: data.icon || '/favicon.ico',
    badge: '/favicon.ico',
    vibrate: [100, 50, 100],
    tag: data.id || 'default',
    renotify: true,
    data: {
      url: data.url || '/dashboard',
      id: data.id
    },
    actions: [
      { action: 'open', title: 'Open' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Daily Habit OS', options)
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  
  const url = event.notification.data?.url || '/dashboard'
  const notifId = event.notification.data?.id
  
  // Track click
  if (notifId && event.action !== 'dismiss') {
    fetch('/api/notifications/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: notifId, action: event.action || 'click' })
    }).catch(() => {})
  }
  
  // Handle action
  if (event.action === 'dismiss') return
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Try to focus existing window
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      // Open new window
      return clients.openWindow(url)
    })
  )
})

// Handle service worker activation
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})
