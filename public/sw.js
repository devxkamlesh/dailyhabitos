/**
 * Runs in the background of the browser. It opens the app without internet, sends ticks that had to wait, and shows
 * reminders. Registered by src/components/providers/PhoneSetup.tsx as /sw.js?v=<build>, so every new build brings
 * its own copy. While developing, v is "dev" and nothing is kept, only reminders work.
 */

const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev'
const CACHE = `habitos-${VERSION}`
const OFFLINE_PAGE = '/offline'
const ICONS = ['/favicon.svg', '/icons/icon-192x192.png', '/icons/badge.png']
const APP_PAGES = /^\/(dashboard|habits|analytics|journal|settings|profile|streak|history|feedback|achievements|focus)(\/|$)/
/** A bad connection can take forever. After this the offline page opens instead. */
const PATIENCE = 10_000

// ---- Opening without internet

/** Keeps the offline page and every file it uses. */
async function keepOfflinePage() {
  const cache = await caches.open(CACHE)
  const page = await fetch(OFFLINE_PAGE, { cache: 'reload' })
  if (!page.ok) throw new Error(`The offline page answered ${page.status}`)
  const html = await page.clone().text()
  const files = new Set(html.match(/\/_next\/static\/[\w./~@%-]+\.\w+/g))
  for (const [file] of html.matchAll(/(?<![\w/])static\/(?:chunks|css|media)\/[\w./~@%-]+\.\w+/g)) files.add(`/_next/${file}`)

  await Promise.all([...files, ...ICONS].map(async (file) => {
    const response = await fetch(file)
    if (!response.ok) throw new Error(`${file} answered ${response.status}`)
    if (file.endsWith('.css')) {
      const css = await response.clone().text()
      const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2?)["']?\)/g)].map(([, font]) => new URL(font, new URL(file, self.location.origin)).href)
      await cache.addAll([...new Set(fonts)])
    }
    await cache.put(file, response)
  }))
  await cache.put(OFFLINE_PAGE, page)
}

self.addEventListener('install', (event) => {
  event.waitUntil((VERSION === 'dev' ? Promise.resolve() : keepOfflinePage()).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  )
})

const kept = async (address) => (await caches.open(CACHE)).match(address, { ignoreSearch: true, ignoreVary: true })

async function openPage(request) {
  let timer
  try {
    return await Promise.race([
      fetch(request),
      new Promise((_, reject) => (timer = setTimeout(() => reject(new Error('too slow')), PATIENCE))),
    ])
  } catch (error) {
    if (await kept(OFFLINE_PAGE)) return Response.redirect(OFFLINE_PAGE)
    throw error
  } finally {
    clearTimeout(timer)
  }
}

if (VERSION !== 'dev') {
  self.addEventListener('fetch', (event) => {
    const { request } = event
    const { origin, pathname } = new URL(request.url)
    if (request.method !== 'GET' || origin !== self.location.origin) return
    // Pages of the app are never kept: they hold somebody's habits. Only the empty offline page is.
    if (request.mode === 'navigate') {
      if (pathname === OFFLINE_PAGE) event.respondWith(kept(OFFLINE_PAGE).then((page) => page ?? fetch(request)))
      else if (APP_PAGES.test(pathname)) event.respondWith(openPage(request))
    } else if (pathname.startsWith('/_next/static/') || ICONS.includes(pathname)) {
      event.respondWith(kept(pathname).then((file) => file ?? fetch(request)))
    }
  })
}

// ---- Ticks that wait. The page does the same in src/lib/habits/device.ts and send.ts.

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('habitos', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('ticks', { keyPath: 'key' })
      request.result.createObjectStore('copy')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withTicks(mode, step) {
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('ticks', mode)
      const request = step(transaction.objectStore('ticks'))
      transaction.oncomplete = () => resolve(request?.result)
      transaction.onabort = transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

/** Throws when there is still no internet, so that the browser tries again later. */
const sendTicks = () => navigator.locks.request('habitos-ticks', async () => {
  const all = await withTicks('readonly', (store) => store.getAll())
  let changed = false
  for (const accountId of new Set(all.map((tick) => tick.accountId))) {
    const ticks = all.filter((tick) => tick.accountId === accountId).slice(0, 500)
    const response = await fetch('/api/habits/ticks', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId,
        ticks: ticks.map(({ habitId, day, amount, at }) => {
          const ago = Date.now() - at
          return { habitId, day, amount, ...(ago > 30_000 && { ago }) }
        }),
      }),
    })
    if (response.status >= 500 || response.status === 429) throw new Error(`The server answered ${response.status}`)
    // Logged out, or somebody else is logged in now: they wait until their owner is back.
    if (!response.ok) continue
    changed = true
    await withTicks('readwrite', (store) => {
      for (const { key, at } of ticks) {
        const found = store.get(key)
        found.onsuccess = () => found.result?.at === at && store.delete(key)
      }
    })
  }
  if (changed) for (const page of await self.clients.matchAll({ type: 'window' })) page.postMessage('habits-changed')
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'ticks') event.waitUntil(sendTicks())
})

// ---- Reminders

self.addEventListener('push', (event) => {
  const notice = event.data?.json() ?? {}
  event.waitUntil(self.registration.showNotification(notice.title ?? 'Habitos', {
    body: notice.body,
    tag: notice.tag,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge.png',
    data: notice,
    actions: notice.tick ? [{ action: 'done', title: 'Done' }] : [],
  }))
})

async function tickFromNotice({ accountId, habitId, day }) {
  const tick = { key: `${accountId} ${habitId} ${day}`, accountId, habitId, day, amount: 1, at: Date.now() }
  await withTicks('readwrite', (store) => store.put(tick))
  await sendTicks().catch(() => self.registration.sync?.register('ticks'))
}

async function openApp() {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const page = pages.find((p) => APP_PAGES.test(new URL(p.url).pathname)) ?? pages[0]
  if (!page) return self.clients.openWindow('/dashboard')
  await page.focus()
  if (new URL(page.url).pathname !== '/dashboard') await page.navigate('/dashboard').catch(() => self.clients.openWindow('/dashboard'))
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { tick } = event.notification.data ?? {}
  event.waitUntil(event.action === 'done' && tick ? tickFromNotice(tick) : openApp())
})
