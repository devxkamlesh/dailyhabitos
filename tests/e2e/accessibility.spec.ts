import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { Secret, TOTP } from 'otpauth'
import { address, main, newPerson, signUp, sql, tick } from './people'

/** Every page, checked with axe for the rules of WCAG 2.2 AA: names for buttons, readable colours, and so on. */

const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
interface Problem { id: string; help: string; nodes: { target: string[]; failureSummary: string }[] }

async function check(page: Page, what: string): Promise<string[]> {
  // A colour halfway through an animation is not one anybody reads.
  await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important }' })
  await page.waitForTimeout(150)
  await page.evaluate(axe)
  const problems = await page.evaluate(async () => {
    const run = (window as unknown as { axe: { run: (at: Document, options: object) => Promise<{ violations: Problem[] }> } }).axe.run
    return (await run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations
  })
  return problems.flatMap(({ id, help, nodes }) =>
    nodes.map((node) => `${what}: ${id} (${help}) at ${node.target.join(' ')} | ${node.failureSummary.split('\n').slice(1).join(' ').trim().slice(0, 260)}`)
  )
}

async function open(page: Page, paths: string[], theme: string) {
  const problems: string[] = []
  for (const path of paths) {
    await page.goto(path)
    await expect(page.getByRole('main').first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    problems.push(...(await check(page, `${theme} ${path}`)))
  }
  return problems
}

const PUBLIC = [
  '/', '/features', '/features/habits', '/blog', '/blog/daily-habit-tracker-guide', '/blog/monthly-habit-tracker-guide', '/about', '/help',
  '/contact', '/newsletter', '/unsubscribe', '/changelog', '/roadmap', '/privacy', '/terms', '/cookies', '/gdpr', '/licenses',
  '/tools/habit-tracker-printable', '/login', '/signup', '/forgot-password', '/reset-password?token=x', '/verify', '/offline', '/no-such-page',
]
const APP = ['/dashboard', '/habits', '/analytics', '/focus', '/journal', '/profile', '/settings', '/settings?section=security', '/settings?section=phone']
const ADMIN = ['/admin', '/admin/users', '/admin/blog', '/admin/blog/new', '/admin/messages', '/admin/newsletter', '/admin/health']

for (const theme of ['light', 'dark'] as const) {
  // A phone in one and a computer in the other, so that both ways to lay out a page are checked.
  test.describe(theme, () => {
    test.use({ extraHTTPHeaders: address(), colorScheme: theme, viewport: theme === 'dark' ? { width: 390, height: 844 } : { width: 1280, height: 800 } })

    test('public pages', async ({ page }) => {
      test.setTimeout(90_000)
      expect(await open(page, PUBLIC, theme)).toEqual([])
    })

    test('the app and the admin area', async ({ page }) => {
      test.setTimeout(90_000)
      const person = newPerson()
      const problems: string[] = []
      await signUp(page, person)
      problems.push(...(await check(page, `${theme} first day`)))
      await main(page).getByRole('button', { name: /^Drink water/ }).click()
      await main(page).getByRole('button', { name: /^Meditate/ }).click()
      await main(page).getByRole('button', { name: /^Next/ }).click()
      problems.push(...(await check(page, `${theme} which days`)))
      await main(page).getByRole('button', { name: 'Start', exact: true }).click()
      await main(page).getByRole('button', { name: 'Not yet, show my dashboard' }).click()
      await tick(page, 'Meditate').click()
      problems.push(...(await open(page, APP, theme)))

      await page.goto('/settings?feedback=1')
      await expect(page.getByRole('dialog', { name: 'Feedback' })).toBeVisible()
      problems.push(...(await check(page, `${theme} feedback`)))

      await page.goto('/habits')
      await page.getByRole('button', { name: 'More for Meditate' }).click()
      problems.push(...(await check(page, `${theme} habit menu`)))
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await expect(page.getByRole('dialog', { name: 'Edit habit', exact: true })).toBeVisible()
      problems.push(...(await check(page, `${theme} edit habit`)))

      // Two-step login is tested elsewhere. Here it only has to be on.
      await page.goto('/settings?section=security')
      await sql('insert into admin (account_id, role) select id, $2 from account where email = $1', [person.email, 'owner'])
      await page.getByRole('button', { name: 'Set up' }).click()
      await page.getByLabel('Your password').fill(person.password)
      await page.getByRole('button', { name: 'Continue' }).click()
      const secret = (await page.locator('code').innerText()).replace(/\s/g, '')
      problems.push(...(await check(page, `${theme} two-step login`)))
      const left = 30_000 - (Date.now() % 30_000)
      if (left < 5_000) await page.waitForTimeout(left + 100)
      await page.getByLabel('6-digit code').fill(new TOTP({ secret: Secret.fromBase32(secret) }).generate())
      await page.getByRole('button', { name: 'Turn on' }).click()
      await page.getByRole('button', { name: 'I have saved them' }).click()
      problems.push(...(await open(page, ADMIN, theme)))
      expect(problems).toEqual([])
    })
  })
}
