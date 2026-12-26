/** The security headers are there, and nothing on the site needs what they forbid. */
import { expect, test } from '@playwright/test'
import { address, start } from './people'

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(address()))

test('no page is stopped by the security policy, and the PDF is still made', async ({ page }) => {
  test.setTimeout(90_000)
  const problems: string[] = []
  page.on('console', (message) => {
    if (/Content Security Policy|violates|hydrat/i.test(message.text())) problems.push(`${page.url()}: ${message.text().slice(0, 200)}`)
  })
  page.on('pageerror', (error) => problems.push(`${page.url()}: ${error.message.slice(0, 200)}`))

  const response = await page.goto('/')
  const policy = response!.headers()['content-security-policy']
  expect(policy).toContain("object-src 'none'")
  expect(policy).not.toContain("'unsafe-eval'")

  await page.goto('/tools/habit-tracker-printable')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click()])
  expect(download.suggestedFilename()).toMatch(/^habit-tracker-.*\.pdf$/)
  const file = Buffer.concat(await (await download.createReadStream()).toArray())
  expect(file.subarray(0, 5).toString()).toBe('%PDF-')
  expect(file.length).toBeGreaterThan(5_000)

  await start(page, ['Read'])
  for (const path of ['/dashboard', '/habits', '/analytics', '/focus', '/journal', '/profile', '/settings', '/settings?section=security']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
  }
  expect(problems).toEqual([])
})

test('pictures are drawn by the server, and huge or odd requests are refused', async ({ request }) => {
  const picture = await request.get('/api/avatar?style=fun-emoji&seed=anything')
  expect(picture.headers()).toMatchObject({ 'content-type': 'image/svg+xml', 'cache-control': expect.stringContaining('immutable'), 'content-security-policy': expect.stringContaining("default-src 'none'") })
  expect(await picture.text()).toMatch(/^<svg/)
  expect(await (await request.get('/api/avatar?style=initials&seed=%3Cscript%3E')).text()).not.toContain('<script')
  for (const wrong of ['', '?style=toString&seed=a', '?style=shapes', `?style=shapes&seed=${'a'.repeat(65)}`]) {
    expect((await request.get(`/api/avatar${wrong}`)).status()).toBe(404)
  }
  const send = (body: string) => request.post('/api/newsletter/subscribe', { headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3100' }, data: body })
  expect((await send(`{"email":"a@example.com","extra":"${'a'.repeat(1_100_000)}"}`)).status()).toBe(400)
  expect((await send('{"email"')).status()).toBe(400)
})
