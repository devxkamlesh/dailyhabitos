import { expect, test, type Page } from '@playwright/test'
import { address, main, month, newPerson, signUp, start, tick, today } from './people'

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(address()))

const saved = (page: Page) => page.waitForResponse((r) => r.url().endsWith('/habits/ticks') && r.ok())
/** The date in India some days ago, as the month view writes it: "Tue, Dec 22". */
const day = (ago: number, options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }, locale = 'en-US') =>
  new Date(Date.now() - ago * 86_400_000).toLocaleDateString(locale, { timeZone: 'Asia/Kolkata', ...options })
const isoDay = (ago: number) => day(ago, { year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-CA')

/** Moves the first day of a habit back, as somebody who comes from paper would. */
async function startedEarlier(page: Page, name: string, ago: number) {
  await page.goto('/habits')
  await page.getByRole('button', { name: `More for ${name}` }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit habit', exact: true })
  await dialog.getByLabel('First day').fill(isoDay(ago))
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toBeHidden()
}

test('the first day: pick, choose days, tick, undo', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))

  await signUp(page, newPerson())
  await expect(main(page).getByRole('heading', { name: 'Welcome, Asha. What would you like to do?' })).toBeVisible()
  await main(page).getByRole('button', { name: /^Drink water/ }).click()
  await main(page).getByLabel('Your own habit').fill('Water the plants')
  await main(page).getByRole('button', { name: 'Add', exact: true }).click()
  await main(page).getByRole('button', { name: 'Next, with 2' }).click()
  await expect(main(page).getByRole('heading', { name: 'On which days?' })).toBeVisible()
  await main(page).getByRole('button', { name: 'Start', exact: true }).click()

  await expect(today(page)).toContainText('0 of 2 done')
  const answer = saved(page)
  await tick(page, 'Water the plants').click()
  await answer
  await expect(main(page).getByRole('heading', { name: 'That is all there is to it' })).toBeVisible()
  await main(page).getByRole('button', { name: 'Go to my dashboard' }).click()
  await expect(today(page)).toContainText('1 of 2 done')

  // Eight glasses, one at a time. Fast taps all arrive.
  const more = today(page).getByRole('button', { name: '1 more, Drink water' })
  for (let i = 0; i < 8; i++) await more.click()
  await expect(today(page)).toContainText('2 of 2 done')
  await expect(page.getByText('Everything is done for today')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(today(page)).toContainText('2 of 2 done')
  await expect(today(page)).toContainText('8 of 8 glasses')

  // Undo, also after a reload.
  await tick(page, 'Water the plants').click()
  await expect(tick(page, 'Water the plants')).toHaveAttribute('aria-pressed', 'false')
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(today(page)).toContainText('1 of 2 done')
  expect(problems).toEqual([])
})

test('yesterday can be fixed, from Today and in the month view', async ({ page }) => {
  await start(page, ['Meditate'])
  await startedEarlier(page, 'Meditate', 3)
  await page.goto('/dashboard')

  await tick(page, 'Meditate').click()
  await today(page).getByRole('button', { name: 'Day before' }).click()
  await expect(today(page)).toContainText('Yesterday')
  await tick(page, 'Meditate').click()
  await expect(today(page)).toContainText('1 of 1 done')
  await today(page).getByRole('button', { name: 'Today', exact: true }).click()
  // The row shows the streak of the habit: today and yesterday.
  await expect(today(page).getByRole('listitem')).toContainText('2 in a row')

  // Two and three days ago may be in the month before.
  for (const ago of [2, 3]) {
    const square = month(page).getByRole('button', { name: `Meditate, ${day(ago)}: not done` })
    if (!(await square.isVisible())) await month(page).getByRole('button', { name: 'Month before' }).click()
    await square.click()
    await expect(month(page).getByRole('button', { name: `Meditate, ${day(ago)}: done` })).toBeVisible()
  }
  await expect(today(page).getByRole('listitem')).toContainText('4 in a row')
  await page.waitForLoadState('networkidle')
  await page.goto('/streak')
  await expect(page).toHaveURL(/\/analytics#streak$/)
  await expect(page.getByRole('region', { name: 'Streak' })).toContainText('4days in a row with everything done')

  // A day that has not come yet cannot be ticked.
  const me = (await (await page.request.get('/api/auth/me')).json()).data.id
  const { habits } = (await (await page.request.get('/api/habits')).json()).data
  const later = await page.request.put('/api/habits/ticks', {
    data: { accountId: me, ticks: [{ habitId: habits[0].id, day: '2099-01-01', amount: 1 }] }, headers: { origin: 'http://localhost:3100' },
  })
  expect((await later.json()).data).toEqual([{ habitId: habits[0].id, day: '2099-01-01', amount: null }])
})

test('seven days in a row earn a badge', async ({ page }) => {
  await start(page, ['Stretch'])
  await startedEarlier(page, 'Stretch', 6)
  await page.goto('/dashboard')
  for (let i = 0; i < 7; i++) {
    await tick(page, 'Stretch').click()
    if (i < 6) await today(page).getByRole('button', { name: 'Day before' }).click()
  }
  await expect(page.getByText('You earned the Week Warrior badge.')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.goto('/achievements')
  await expect(page).toHaveURL(/\/analytics#badges$/)
  await expect(page.getByRole('region', { name: 'Badges' })).toContainText('1 of 6 earned')
  await page.goto('/profile')
  await expect(main(page)).toContainText('7 days')
})

test('add, edit, move, pause and delete a habit', async ({ page }) => {
  await start(page, ['Read', 'Tidy up'])
  await page.goto('/habits/new')
  await page.getByLabel('Name', { exact: true }).fill('Call home')
  await page.getByRole('button', { name: 'Weekends' }).click()
  await page.getByRole('button', { name: 'My own' }).click()
  await page.getByLabel('Name of the group').fill('Family')
  await page.getByRole('button', { name: 'Add habit' }).click()
  await expect(page).toHaveURL(/\/habits$/)
  const cards = main(page).getByRole('listitem').filter({ has: page.getByRole('button') })
  await expect(cards).toHaveCount(3)
  await expect(cards.last()).toContainText('Family · Weekends')

  await page.getByRole('button', { name: 'Reorder' }).click()
  await page.getByRole('button', { name: /^Move Call home/ }).focus()
  const moved = page.waitForResponse((r) => r.url().endsWith('/order') && r.ok())
  await page.keyboard.press('ArrowUp')
  await moved
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.reload()
  await expect(cards.getByRole('heading')).toHaveText(['Read', 'Call home', 'Tidy up'])

  await page.getByRole('button', { name: 'More for Read' }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Name', { exact: true }).fill('Read a book')
  await page.getByLabel('How much').fill('20')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(cards.first()).toContainText('0 of 20 pages')

  await page.getByRole('button', { name: 'More for Tidy up' }).click()
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await page.goto('/dashboard')
  await expect(tick(page, 'Read a book')).toBeVisible()
  await expect(tick(page, 'Tidy up')).toBeHidden()
  await page.goto('/habits')
  await page.getByRole('button', { name: 'Start again, Tidy up' }).click()
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeHidden()

  // A forgotten day can be ticked right here.
  await startedEarlier(page, 'Tidy up', 2)
  await page.getByRole('button', { name: `Tidy up, ${day(1)}: not done` }).click()
  await expect(page.getByRole('button', { name: `Tidy up, ${day(1)}: done` })).toHaveAttribute('aria-pressed', 'true')
  await expect(cards.filter({ hasText: 'Tidy up' })).toContainText('1 in a row')

  await page.getByRole('button', { name: 'More for Tidy up' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('This cannot be undone.')).toBeVisible()
  await page.getByRole('button', { name: 'Delete', exact: true }).last().click()
  await expect(cards).toHaveCount(2)
  await page.reload()
  await expect(cards).toHaveCount(2)
})

test('a note on a day', async ({ page }) => {
  await start(page, ['Read'])
  await today(page).getByRole('button', { name: 'Note for Read' }).click()
  const dialog = page.getByRole('dialog', { name: 'Read' })
  await dialog.getByLabel('How much (pages)').fill('12')
  await dialog.getByLabel(/^Note/).fill('The one about the lighthouse')
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(today(page)).toContainText('12 of 10 pages')
  await month(page).getByRole('link', { name: 'Read' }).click()
  await expect(main(page)).toContainText('The one about the lighthouse')
})

test('a tick waits while the server cannot be reached, and is sent later', async ({ page }) => {
  await start(page, ['Stretch'])
  await page.route('**/api/habits/ticks', (route) => route.abort())
  await tick(page, 'Stretch').click()
  await expect(page.getByText('No internet. 1 tick is kept on this device and sent when you are back online.')).toBeVisible()
  // Still there after loading the page again, although the server knows nothing of it.
  await page.reload()
  await expect(tick(page, 'Stretch')).toHaveAttribute('aria-pressed', 'true')
  await page.unroute('**/api/habits/ticks')
  await expect(page.getByText(/1 tick is kept/)).toBeHidden({ timeout: 20_000 })
  const { habits } = (await (await page.request.get('/api/habits')).json()).data
  expect(habits[0].ticks.amounts).toEqual([1])
})

test('a tick on a habit that was deleted somewhere else is taken back', async ({ page }) => {
  await start(page, ['Stretch', 'Meditate'])
  const { habits } = (await (await page.request.get('/api/habits')).json()).data
  const stretch = habits.find((h: { name: string }) => h.name === 'Stretch')
  await page.request.delete(`/api/habits/${stretch.id}`, { headers: { origin: 'http://localhost:3100' } })
  await tick(page, 'Stretch').click()
  await expect(page.getByText(/That tick was not saved/)).toBeVisible()
  await expect(tick(page, 'Stretch')).toBeHidden()
  await expect(tick(page, 'Meditate')).toBeVisible()
})

test('two people on one computer never see each other', async ({ page }) => {
  await start(page, ['Stretch'])
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }))
  await signUp(page, newPerson())
  await expect(main(page).getByRole('heading', { name: /^Welcome/ })).toBeVisible()
  await expect(tick(page, 'Stretch')).toBeHidden()
})
