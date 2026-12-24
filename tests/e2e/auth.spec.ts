import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { Secret, TOTP } from 'otpauth'
import { Client } from 'pg'

interface SentEmail { to: string | string[]; subject: string; text: string }
const outside = async (): Promise<{ database: string; emails: SentEmail[] }> => (await fetch('http://127.0.0.1:3101')).json()

/** The newest email to someone whose subject matches. Waits, because emails are sent after the page has its answer. */
async function email(to: string, subject: RegExp): Promise<SentEmail> {
  let found: SentEmail | undefined
  await expect(async () => {
    found = (await outside()).emails.filter((mail) => [mail.to].flat().includes(to) && subject.test(mail.subject)).at(-1)
    expect(found, `an email to ${to} about ${subject}`).toBeTruthy()
  }).toPass({ timeout: 10_000 })
  return found!
}
/** The path of the link in an email, so it also works when the app was built for another address. */
const linkIn = (mail: SentEmail) => {
  const url = new URL(/https?:\/\/\S+/.exec(mail.text)![0])
  return url.pathname + url.search
}

/** One finished line of SQL, because the local database mixes up questions with values sent apart. */
async function sql(before: string, value: string) {
  const client = new Client({ connectionString: (await outside()).database.split('?')[0], ssl: false })
  await client.connect()
  try {
    return (await client.query(before + client.escapeLiteral(value))).rows
  } finally {
    await client.end()
  }
}

const newPerson = () => ({ email: `${randomBytes(6).toString('hex')}@example.com`, password: randomBytes(9).toString('hex') })
type Person = ReturnType<typeof newPerson>

async function signUp(page: Page, person: Person) {
  await page.goto('/signup')
  await page.getByLabel('Your name').fill('Asha Rao')
  await page.getByLabel('Email').fill(person.email)
  await page.getByLabel('Password', { exact: true }).fill(person.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}
async function fillLogin(page: Page, person: Person) {
  await page.getByLabel('Email').fill(person.email)
  await page.getByLabel('Password', { exact: true }).fill(person.password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}

// Tries are limited for each address, so every test comes from its own.
const address = () => ({ 'x-real-ip': `2001:db8::${randomBytes(2).toString('hex')}:${randomBytes(2).toString('hex')}` })
test.beforeEach(({ context }) => context.setExtraHTTPHeaders(address()))

test('signing up, confirming the email and a new password by email', async ({ page, browser }) => {
  const person = newPerson()
  await signUp(page, person)
  await expect(page.getByText('Confirm your email')).toBeVisible()
  await page.goto('/settings')
  await expect(page.getByRole('main').getByLabel('Time zone')).toHaveValue('Asia/Kolkata')

  await page.goto(linkIn(await email(person.email, /confirm/i)))
  await expect(page.getByText('Thank you. You can carry on.')).toBeVisible()
  await page.goto('/dashboard')
  await expect(page.getByText('Confirm your email')).toBeHidden()

  // Another device forgot the password.
  const other = await (await browser.newContext({ extraHTTPHeaders: address() })).newPage()
  await other.goto('/forgot-password')
  await other.getByLabel('Email').fill(person.email)
  await other.getByRole('button', { name: /link/i }).click()
  await other.goto(linkIn(await email(person.email, /password/i)))
  person.password = randomBytes(9).toString('hex')
  await other.getByLabel('New password').fill(person.password)
  await other.getByLabel('Confirm password').fill(person.password)
  await other.getByRole('button', { name: 'Update password' }).click()
  await expect(other).toHaveURL(/\/login/)
  await fillLogin(other, person)
  await expect(other).toHaveURL(/\/dashboard/)

  // The first device is logged out, and ends up at the login page instead of going round in circles.
  await page.goto('/settings')
  await expect(page).toHaveURL(/\/login\?/)
  await fillLogin(page, person)
  await expect(page).toHaveURL(/\/settings/)
})

test('two-step login', async ({ page }) => {
  const person = newPerson()
  await signUp(page, person)
  await page.goto('/settings?section=security')
  await page.getByRole('button', { name: 'Set up' }).click()
  await page.getByLabel('Your password').fill(person.password)
  await page.getByRole('button', { name: 'Continue' }).click()
  const secret = (await page.locator('code').innerText()).replace(/\s/g, '')
  const code = (steps: number) => new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: Date.now() + steps * 30_000 })
  await page.getByLabel('6-digit code').fill(code(-1))
  await page.getByRole('button', { name: 'Turn on' }).click()
  const backup = await page.getByRole('listitem').filter({ hasText: /^[A-Z0-9]{5}-[A-Z0-9]{5}$/ }).first().innerText()
  await page.getByRole('button', { name: 'I have saved them' }).click()
  await expect(page.getByText('Two-step login is on')).toBeVisible()

  for (const answer of ['app', 'backup']) {
    await page.context().clearCookies()
    await page.goto('/login?redirect=/profile')
    await fillLogin(page, person)
    await expect(page).toHaveURL(/\/login\/code/)
    // The password alone does not open the app.
    expect((await page.request.get('/api/auth/me').then((r) => r.json())).data).toBeNull()
    if (answer === 'backup') await page.getByRole('button', { name: 'I do not have my phone' }).click()
    await page.getByLabel(answer === 'backup' ? 'Backup code' : '6-digit code').fill(answer === 'backup' ? backup : code(0))
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    await expect(page).toHaveURL(/\/profile/)
  }
})

test('name, time zone, theme, download, and deleting the account', async ({ page, request }) => {
  const person = newPerson()
  await signUp(page, person)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByLabel('Name').fill('Asha R')
  await page.getByRole('button', { name: 'Face 3' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Asha R', exact: true })).toBeVisible()

  await page.goto('/settings')
  await page.getByRole('main').getByLabel('Time zone').selectOption('America/New_York')
  await expect(page.getByText('your days follow New York')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('main').getByLabel('Time zone')).toHaveValue('America/New_York')

  await page.goto('/settings?section=appearance')
  await page.getByRole('main').getByRole('button', { name: /dark/i }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.goto('/settings?section=data')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Everything (JSON)' }).click()])
  const file = JSON.parse(await (await download.createReadStream()).toArray().then((parts) => Buffer.concat(parts).toString()))
  expect(file.account).toMatchObject({ email: person.email, name: 'Asha R', timeZone: 'America/New_York', theme: 'dark' })

  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByLabel('Your password').fill('not the password')
  await page.getByRole('button', { name: 'Delete in 7 days' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible()
  await page.getByLabel('Your password').fill(person.password)
  await page.getByRole('button', { name: 'Delete in 7 days' }).click()
  await expect(page.getByText('Your account will be deleted on')).toBeVisible()
  await email(person.email, /delete/i)

  // Changes their mind, and back again.
  await page.getByRole('main').getByRole('button', { name: 'Keep my account' }).click()
  await expect(page.getByText('Your account will be deleted on')).toBeHidden()
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByLabel('Your password').fill(person.password)
  await page.getByRole('button', { name: 'Delete in 7 days' }).click()
  await expect(page.getByText('Your account will be deleted on')).toBeVisible()

  // Seven days pass.
  await sql('update account set delete_at = now() where email = ', person.email)
  expect((await request.post('/api/cron/accounts')).status()).toBe(401)
  expect((await request.post('/api/cron/accounts', { headers: { authorization: 'Bearer only-for-browser-tests' } })).ok()).toBe(true)
  await email(person.email, /has been deleted|is deleted|was deleted/i)
  expect(await sql('select 1 from account where email = ', person.email)).toEqual([])
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login/)
})

test('Google login', async ({ page }) => {
  const start = await page.request.get('/api/auth/google?redirect=/journal&timeZone=Asia/Kolkata', { maxRedirects: 0 })
  test.skip(!start.headers().location?.startsWith('https://accounts.google.com'), 'Built without NEXT_PUBLIC_GOOGLE_CLIENT_ID')
  const state = new URL(start.headers().location).searchParams.get('state')!
  const { email: ravi } = newPerson()
  const code = Buffer.from(JSON.stringify({ sub: ravi, email: ravi, email_verified: true, name: 'Ravi' })).toString('base64url')

  await page.goto(`/auth/callback?code=${code}&state=wrong`)
  await expect(page.getByText('That login could not be checked')).toBeVisible()

  const again = await page.request.get('/api/auth/google?redirect=/journal&timeZone=Asia/Kolkata', { maxRedirects: 0 })
  await page.goto(`/auth/callback?code=${code}&state=${new URL(again.headers().location).searchParams.get('state')}`)
  await expect(page).toHaveURL(/\/journal/)
  expect(state).not.toBe('wrong')
  const { data } = await page.request.get('/api/auth/me').then((r) => r.json())
  expect(data).toMatchObject({ email: ravi, fullName: 'Ravi', timeZone: 'Asia/Kolkata', emailVerified: true })
})

test('every page of the app opens for a new account', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(`${page.url()} ${error.message}`))
  await signUp(page, newPerson())
  for (const path of ['/dashboard', '/habits', '/focus', '/journal', '/analytics', '/achievements', '/feedback', '/notifications', '/profile', '/settings']) {
    const response = await page.goto(path)
    expect([path, response!.status()]).toEqual([path, 200])
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0)
  }
  expect(problems).toEqual([])
})

test('pages of the app and the admin area need a login', async ({ page }) => {
  for (const path of ['/dashboard', '/admin', '/settings?section=data']) {
    await page.goto(path)
    await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(path)}`)
  }
  await signUp(page, newPerson())
  await page.goto('/admin')
  await expect(page).not.toHaveURL(/\/admin/)
})
