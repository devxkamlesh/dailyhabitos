import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { address, main, month, start, tick, today } from './people'

test.use({ serviceWorkers: 'allow' })
test.beforeEach(({ context }) => context.setExtraHTTPHeaders(address()))

/** Waits until the app has been kept on the device, and its copy of the habits too. */
async function ready(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.waitForTimeout(600)
}
const savedTicks = async (page: Page) => {
  const { habits } = (await (await page.request.get('/api/habits')).json()).data
  return Object.fromEntries(habits.map((h: { name: string; ticks: { amounts: number[] } | null }) => [h.name, h.ticks?.amounts.at(-1) ?? 0]))
}
const worker = async (context: BrowserContext) => context.serviceWorkers()[0] ?? context.waitForEvent('serviceworker')

test('opens and ticks without internet, and sends the ticks afterwards', async ({ page, context }) => {
  await start(page, ['Stretch', 'Meditate', 'Drink water'])
  await ready(page)
  await context.setOffline(true)
  await expect(page.getByText('No internet. You can still tick.')).toBeVisible()
  await tick(page, 'Stretch').click()
  await expect(page.getByText('1 tick is kept on this device')).toBeVisible()

  // Opened again without internet, as from the home screen.
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/offline$/)
  await expect(tick(page, 'Stretch')).toHaveAttribute('aria-pressed', 'true')
  await tick(page, 'Meditate').click()
  const more = today(page).getByRole('button', { name: '1 more, Drink water' })
  for (let i = 0; i < 3; i++) await more.click()
  await expect(page.getByText('3 ticks are kept on this device')).toBeVisible()
  await expect(month(page)).toBeVisible()
  // And again: nothing is lost.
  await page.goto('/habits')
  await expect(today(page)).toContainText('2 of 3 done')
  await expect(today(page)).toContainText('3 of 8 glasses')
  // Changing your mind works too.
  await tick(page, 'Stretch').click()
  await expect(tick(page, 'Stretch')).toHaveAttribute('aria-pressed', 'false')

  await context.setOffline(false)
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 })
  await expect(today(page)).toContainText('1 of 3 done')
  await expect(page.getByText(/kept on this device/)).toBeHidden()
  expect(await savedTicks(page)).toEqual({ Stretch: 0, Meditate: 1, 'Drink water': 3 })
})

test('a newer tick from another device wins, and logging out leaves nothing behind', async ({ page, context }) => {
  await start(page, ['Drink water'])
  await ready(page)
  await context.setOffline(true)
  await today(page).getByRole('button', { name: '1 more, Drink water' }).click()
  await expect(page.getByText('1 tick is kept on this device')).toBeVisible()
  // Makes the waiting tick two hours old.
  await page.evaluate(() => new Promise<void>((resolve) => {
    const open = indexedDB.open('habitos')
    open.onsuccess = () => {
      const store = open.result.transaction('ticks', 'readwrite').objectStore('ticks')
      const all = store.getAll()
      all.onsuccess = () => {
        for (const one of all.result) store.put({ ...one, at: one.at - 7_200_000 })
      }
      store.transaction.oncomplete = () => (open.result.close(), resolve())
    }
  }))
  await page.close()
  await context.setOffline(false)

  const other = await context.newPage()
  const me = (await (await other.request.get('/api/auth/me')).json()).data
  const { habits, today: day } = (await (await other.request.get('/api/habits')).json()).data
  await other.request.put('/api/habits/ticks', {
    data: { accountId: me.id, ticks: [{ habitId: habits[0].id, day, amount: 6 }] }, headers: { origin: 'http://localhost:3100' },
  })
  await other.goto('/dashboard')
  await expect(today(other)).toContainText('6 of 8 glasses')
  expect(await savedTicks(other)).toEqual({ 'Drink water': 6 })

  await ready(other)
  // The log in page is slow, so the old page has the time to keep its copy once more.
  await other.evaluate(() => {
    const real = window.fetch
    window.fetch = async (...args) => {
      if (String(args[0] instanceof Request ? args[0].url : args[0]).includes('/login')) await new Promise((done) => setTimeout(done, 1500))
      return real(...args)
    }
  })
  await other.getByRole('button', { name: 'Logout' }).click()
  await expect(other).toHaveURL(/\/login/)
  await context.setOffline(true)
  await other.goto('/dashboard')
  await expect(other.getByText('Your habits are not on this device yet.')).toBeVisible()
})

test('reminders: a time for a habit, this device, quiet hours, and ticking from the notification', async ({ page, context }) => {
  await context.grantPermissions(['notifications'])
  // No push service in a test: the browser says it has an address, and the message is handed over below.
  await page.addInitScript(() => {
    let current: unknown = null
    const subscription = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test',
      toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/test', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } }),
      unsubscribe: async () => ((current = null), true),
    }
    PushManager.prototype.getSubscription = async () => current as PushSubscription | null
    PushManager.prototype.subscribe = async () => (current = subscription) as unknown as PushSubscription
  })
  await start(page, ['Stretch'])
  await ready(page)

  await page.goto('/habits')
  await page.getByRole('button', { name: 'More for Stretch' }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit habit', exact: true })
  await dialog.getByRole('button', { name: 'Add a time' }).click()
  await dialog.getByLabel('Reminder 1', { exact: true }).fill('07:15')
  await dialog.getByRole('button', { name: 'Turn on for this device' }).click()
  await expect(dialog.getByRole('button', { name: 'Turn on for this device' })).toBeHidden()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toBeHidden()

  await page.goto('/notifications')
  await expect(page).toHaveURL(/\/settings\?section=phone$/)
  await expect(main(page)).toContainText('Stretch (07:15)')
  await main(page).getByRole('button', { name: 'Turn on', exact: true }).click()
  await expect(main(page).getByRole('button', { name: 'Save', exact: true })).toBeDisabled()
  await main(page).getByRole('button', { name: 'Stop all reminders' }).click()
  await expect(main(page)).toContainText('Stopped on every device.')
  await page.reload()
  await expect(main(page).getByRole('button', { name: 'Start them again' })).toBeVisible()
  await expect(main(page).getByLabel('From')).toHaveValue('22:00')

  // The message as the server writes it, handed to the background script.
  const me = (await (await page.request.get('/api/auth/me')).json()).data.id
  const { habits, today: day } = (await (await page.request.get('/api/habits')).json()).data
  const notice = { title: 'Stretch', body: 'It is time.', tag: 'x', tick: { accountId: me, habitId: habits[0].id, day } }
  const devtools = await context.newCDPSession(page)
  const registration = new Promise<string>((resolve) => {
    devtools.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => registrations[0] && resolve(registrations[0].registrationId))
  })
  await devtools.send('ServiceWorker.enable')
  await devtools.send('ServiceWorker.deliverPushMessage', { origin: 'http://localhost:3100', registrationId: await registration, data: JSON.stringify(notice) })
  const background = await worker(context)
  const shown = () => background.evaluate(async () => {
    const self = globalThis as unknown as { registration: ServiceWorkerRegistration }
    return (await self.registration.getNotifications()).map((n) => [n.title, n.body])
  })
  await expect.poll(shown).toEqual([['Stretch', 'It is time.']])

  await page.goto('/dashboard')
  await expect(tick(page, 'Stretch')).toHaveAttribute('aria-pressed', 'false')
  await background.evaluate((data) => (globalThis as unknown as { tickFromNotice(tick: unknown): Promise<void> }).tickFromNotice(data), notice.tick)
  await expect(tick(page, 'Stretch')).toHaveAttribute('aria-pressed', 'true')
  expect(await savedTicks(page)).toEqual({ Stretch: 1 })
})

test('a phone is offered the home screen, until it says no', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://localhost:3100', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, extraHTTPHeaders: address(),
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  })
  const page = await context.newPage()
  await start(page, ['Stretch'])
  const card = page.getByRole('region', { name: 'Put Habitos on your home screen' })
  await expect(card).toContainText('Add to Home Screen')
  await card.getByRole('button', { name: 'Not now' }).click()
  await expect(card).toBeHidden()
  await page.reload()
  await expect(today(page)).toBeVisible()
  await expect(card).toBeHidden()
  await context.close()
})
