import { expect, test, type Page } from '@playwright/test'
import { address, main, sql, start, tick, today } from './people'

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(address()))

const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const myId = async (page: Page) => (await (await page.request.get('/api/auth/me')).json()).data.id as string
/** As if this much time went by for the timer. */
const pass = async (page: Page, minutes: number) =>
  sql(`update focus_session set ends_at = ends_at - make_interval(secs => $2::float8 * 60) where account_id = $1 and ends_at is not null`, [await myId(page), minutes])
const recent = (page: Page) => page.getByRole('region', { name: 'Recent' }).getByRole('listitem')
const timer = (page: Page) => main(page).getByRole('timer')

test('the focus timer goes on while the app is closed, and ticks the habit', async ({ page, context }) => {
  await start(page, ['Meditate'])
  await page.goto('/focus')
  await expect(timer(page)).toHaveText('25:00')
  await main(page).getByRole('button', { name: '15 min', exact: true }).click()
  await main(page).getByRole('button', { name: /^Meditate/ }).click()
  await main(page).getByRole('button', { name: 'Start', exact: true }).click()
  await expect(timer(page)).toHaveText(/^14:5\d$/)

  // On another page it is in the top bar. The habit is not ticked yet.
  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await expect(page.getByRole('link', { name: 'Focus timer, running' })).toHaveText(/14:\d\d/)
  await expect(tick(page, 'Meditate')).toHaveAttribute('aria-pressed', 'false')

  await page.close()
  const again = await context.newPage()
  await pass(again, 10)
  await again.goto('/focus')
  await expect(timer(again)).toHaveText(/^04:\d\d$/)
  await expect(main(again).getByRole('button', { name: 'Pause' })).toBeVisible()

  // Closed again, and this time it ends without anybody looking.
  await again.close()
  const later = await context.newPage()
  await pass(later, 5)
  await later.goto('/dashboard')
  await expect(tick(later, 'Meditate')).toHaveAttribute('aria-pressed', 'true')
  await later.goto('/focus')
  await expect(recent(later)).toHaveCount(1)
  await expect(recent(later)).toContainText('Meditate')
  await expect(recent(later)).toContainText('15 min')
  // The length of the last time.
  await expect(timer(later)).toHaveText('15:00')
})

test('the timer ends on the screen, pauses, and gives minutes to a habit in minutes', async ({ page }) => {
  await start(page, ['Read'])
  await sql('update habit set unit = $2 where account_id = $1', [await myId(page), 'minutes'])
  const { habits } = (await (await page.request.get('/api/habits')).json()).data
  const target = habits[0].schedule[0].target as number
  await page.goto('/dashboard')
  await today(page).getByRole('link', { name: 'Focus timer for Read' }).click()
  await expect(page).toHaveURL(/\/focus/)
  await expect(main(page).getByRole('button', { name: /^Read/ })).toHaveAttribute('aria-pressed', 'true')
  await main(page).getByRole('button', { name: '25 min', exact: true }).click()
  await main(page).getByRole('button', { name: 'Start', exact: true }).click()
  await main(page).getByRole('button', { name: 'Pause' }).click()
  await expect(main(page)).toContainText('Paused')
  const stands = await timer(page).textContent()
  await page.waitForTimeout(1500)
  await expect(timer(page)).toHaveText(stands!)
  await page.keyboard.press('Escape')
  await main(page).getByRole('button', { name: 'Go on' }).click()
  await expect(main(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  // The space bar does the same, also after a click on another button.
  await main(page).getByRole('switch', { name: 'Sound at the end' }).click()
  await page.keyboard.press(' ')
  await expect(main(page)).toContainText('Paused')
  await page.keyboard.press(' ')

  await expect(main(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  await pass(page, 24.93)
  await page.reload()
  await expect(main(page)).toContainText('25 minutes done', { timeout: 10_000 })
  await expect(main(page)).toContainText(`Read: 25 of ${target} minutes today.`)

  // Stopped early: whole minutes count, and it asks first.
  await main(page).getByRole('button', { name: 'Another one' }).click()
  await expect(main(page).getByRole('button', { name: /^Read/ })).toHaveAttribute('aria-pressed', 'true')
  await main(page).getByRole('button', { name: '45 min', exact: true }).click()
  await main(page).getByRole('button', { name: 'Start', exact: true }).click()
  await expect(main(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  await pass(page, 7.5)
  await page.reload()
  await main(page).getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.getByText('7 minutes are kept.')).toBeVisible()
  await page.getByRole('button', { name: 'Stop', exact: true }).last().click()
  await expect(recent(page).first()).toContainText('stopped early')
  await expect(main(page).getByRole('button', { name: /^Read/ })).toContainText(`32 of ${target} min today`)
})

test('the journal saves while you write, on any day, and finds it again', async ({ page }) => {
  await start(page, ['Meditate'])
  await page.goto('/journal')
  await main(page).getByRole('button', { name: 'Good', exact: true }).click()
  await main(page).getByLabel('Reflection').fill('Rain all day. We stayed in.')
  await expect(main(page).getByRole('button', { name: 'Saved' })).toBeVisible()
  await page.reload()
  await expect(main(page).getByLabel('Reflection')).toHaveValue('Rain all day. We stayed in.')
  await expect(main(page).getByRole('button', { name: 'Good', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Leaving the day in the middle of a sentence loses nothing.
  await main(page).getByRole('button', { name: 'Day before' }).click()
  await expect(main(page).getByLabel('Reflection')).toHaveValue('')
  await main(page).getByLabel('Gratitude').fill('Soup from next door')
  await main(page).getByRole('button', { name: 'Day after' }).click()
  await expect(main(page).getByLabel('Reflection')).toHaveValue('Rain all day. We stayed in.')
  await expect(main(page).getByRole('button', { name: 'Day after' })).toBeDisabled()

  // Neither does going to another page.
  await main(page).getByLabel('Wins').fill('Fixed the lamp')
  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await expect(page).toHaveURL(/dashboard/)
  await expect(main(page).getByRole('link', { name: /^Journal/ })).toContainText('Written today, mood: good')
  await page.waitForLoadState('networkidle')

  await page.goto(`/journal?day=${day(1)}`)
  await expect(main(page).getByLabel('Gratitude')).toHaveValue('Soup from next door')
  const past = page.getByRole('region', { name: 'Past entries' })
  await expect(past.getByRole('listitem')).toHaveCount(2)
  await past.getByRole('searchbox').fill('RAIN')
  await expect(past.getByRole('listitem')).toHaveCount(1)
  await expect(past.locator('mark')).toHaveText('Rain')
  await past.getByRole('listitem').getByRole('button').click()
  await expect(main(page).getByLabel('Wins')).toHaveValue('Fixed the lamp')
  await expect(page).toHaveURL(/\/journal$/)
  await past.getByRole('searchbox').fill('zebra')
  await expect(past).toContainText('Nothing found.')

  // The calendar knows which days have an entry. It is beside the page, and on a phone in a pop-up.
  await expect(page.getByRole('region', { name: 'Calendar' }).getByRole('button', { name: /, good$/ })).toHaveAttribute('aria-current', 'date')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('region', { name: 'Calendar' })).toBeHidden()
  await main(page).getByRole('button', { name: /Choose another day/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /, good$/ }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  // Wiping everything removes the entry.
  await main(page).getByRole('button', { name: 'Good', exact: true }).click()
  await main(page).getByLabel('Reflection').fill('')
  await main(page).getByLabel('Wins').fill('')
  await expect.poll(async () => (await (await page.request.get('/api/journal')).json()).data.entries.length).toBe(1)
})

test('two devices on one journal day: nothing is written over in silence', async ({ page, context }) => {
  await start(page, ['Meditate'])
  await page.goto('/journal')
  const other = await context.newPage()
  await other.goto('/journal')
  await other.getByLabel('Wins').fill('From the phone')
  await expect(other.getByRole('button', { name: 'Saved' })).toBeVisible()
  await main(page).getByLabel('Wins').fill('From the computer')
  await expect(main(page).getByRole('alert')).toContainText('This day was also changed on another device.')
  await main(page).getByRole('button', { name: 'Keep mine' }).click()
  await expect(main(page).getByRole('button', { name: 'Saved' })).toBeVisible()
  await other.reload()
  await expect(other.getByLabel('Wins')).toHaveValue('From the computer')
  // Nobody else can write into this journal, also not with the right id.
  const answer = await page.request.put('/api/journal/entry', {
    data: { accountId: '00000000-0000-4000-8000-000000000000', day: day(0), version: null, mood: 1, reflection: '', gratitude: '', wins: '', challenges: '' },
    headers: { origin: 'http://localhost:3100' },
  })
  expect(answer.status()).toBe(403)
})

test('Insights shows the numbers you get when you count by hand', async ({ page }) => {
  await start(page, ['Meditate', 'Read'])
  const me = await myId(page)
  const { habits } = (await (await page.request.get('/api/habits')).json()).data as { habits: { id: string; name: string; schedule: { target: number }[] }[] }
  const [meditate, read] = ['Meditate', 'Read'].map((name) => habits.find((h) => h.name === name)!)
  // Both began 9 days ago, every day. Meditate: all days but one. Read: 4 days enough, 2 days too little.
  await sql('update habit_schedule set starts_on = $2, weekdays = 127 where account_id = $1', [me, day(9)])
  const put = (habit: { id: string }, ago: number, amount: number) =>
    sql('insert into tick (account_id, habit_id, day, amount) values ($1, $2, $3, $4)', [me, habit.id, day(ago), amount])
  for (const ago of [0, 1, 2, 3, 4, 6, 7, 8, 9]) await put(meditate, ago, 1)
  const enough = read.schedule[0].target
  for (const [ago, amount] of [[1, enough], [2, enough], [3, enough + 5], [9, enough], [5, enough - 1], [6, 1]]) await put(read, ago, amount)
  await sql(`insert into focus_session (account_id, day, planned_minutes, focused_seconds, status, ended_at) values ($1, $2, 45, 2700, 'done', now()), ($1, $3, 60, 1800, 'stopped', now())`, [me, day(1), day(2)])
  await sql('insert into journal_entry (account_id, day, mood) values ($1, $2, 5), ($1, $3, 2)', [me, day(1), day(5)])

  await page.goto('/analytics')
  // Meditate 9 of 10. Read 4 of 9, because today is not over. Together 13 of 19.
  const score = page.getByRole('region', { name: 'Consistency score' })
  await expect(score).toContainText('13 of 19 done')
  const table = page.getByRole('region', { name: 'Habits', exact: true })
  await expect(table.getByRole('row', { name: /Meditate/ })).toContainText('90%')
  await expect(table.getByRole('row', { name: /Meditate/ })).toContainText('5 days')
  await expect(table.getByRole('row', { name: /Read/ })).toContainText('44%')
  await expect(table.getByRole('row', { name: /Read/ })).toContainText('3 days')
  // Both done 1, 2, 3 and 9 days ago. Today is open, so the streak is 3.
  await expect(page.getByRole('region', { name: 'Streak' })).toContainText('3days in a row with everything done')
  await expect(page.getByRole('region', { name: 'Focus' })).toContainText('1 h 15 min in 2 sessions')
  const moods = page.getByRole('region', { name: 'Moods' })
  await expect(moods.getByRole('listitem').first()).toContainText('100%, 1 day')
  await expect(moods.getByRole('listitem').last()).toContainText('0%, 1 day')
  await expect(page.getByRole('region', { name: 'Badges' })).toContainText('0 of 6 earned')

  for (const period of ['12 weeks', '12 months']) {
    await main(page).getByRole('button', { name: period }).click()
    await expect(score.getByRole('listitem')).toHaveCount(12)
    // In January the 12 months begin later than the habits did.
    if (period === '12 weeks') await expect(score).toContainText('13 of 19 done')
  }
})

test('no page is wider than a phone or has an empty end, also with a very long name', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await start(page, ['Meditate'])
  await sql('update habit set name = $2 where account_id = $1', [await myId(page), 'Read before bed, at least one chapter of something good'])
  for (const path of ['/dashboard', '/habits', '/focus', '/journal', '/analytics', '/profile', '/settings']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect([path, await main(page).evaluate((m) => m.scrollWidth - m.clientWidth)]).toEqual([path, 0])
    // Only the part under the top bar scrolls. If the page around it does too, there is an empty screen at the end.
    expect([path, await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)]).toEqual([path, 0])
  }
})
