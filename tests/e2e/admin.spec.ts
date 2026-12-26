import { expect, test, type Page } from '@playwright/test'
import { Secret, TOTP } from 'otpauth'
import { address, main, newPerson, outside, signUp, sql, type Person } from './people'

test.use({ extraHTTPHeaders: address() })

const makeAdmin = (person: Person, role: string) =>
  sql('insert into admin (account_id, role) select id, $2 from account where email = $1', [person.email, role])

/** An admin with two-step login, the way a person turns it on. */
async function admin(page: Page, role: string) {
  const person = newPerson()
  await signUp(page, person)
  await makeAdmin(person, role)
  // Without two-step login the way in leads to the place to turn it on.
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/settings\?section=security/)
  await expect(main(page).getByText('You are an admin. Turn on two-step login below')).toBeVisible()
  await page.getByRole('button', { name: 'Set up' }).click()
  await page.getByLabel('Your password').fill(person.password)
  await page.getByRole('button', { name: 'Continue' }).click()
  const secret = (await page.locator('code').innerText()).replace(/\s/g, '')
  const left = 30_000 - (Date.now() % 30_000)
  if (left < 5_000) await page.waitForTimeout(left + 100)
  await page.getByLabel('6-digit code').fill(new TOTP({ secret: Secret.fromBase32(secret) }).generate())
  await page.getByRole('button', { name: 'Turn on' }).click()
  await page.getByRole('button', { name: 'I have saved them' }).click()
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  return person
}

test('find a user, close the account and open it again', async ({ page, browser }) => {
  test.setTimeout(60_000)
  const person = newPerson()
  const theirs = await (await browser.newContext({ extraHTTPHeaders: address() })).newPage()
  await signUp(theirs, person)
  await admin(page, 'support')

  await page.getByRole('link', { name: 'Users', exact: true }).first().click()
  await page.getByRole('searchbox').fill(person.email)
  await page.getByRole('searchbox').press('Enter')
  // They have not opened the link in the email.
  await main(page).getByRole('link', { name: /^Not confirmed/ }).click()
  await expect(page).toHaveURL(/show=unconfirmed/)
  await expect(main(page).getByRole('listitem')).toHaveCount(1)
  await main(page).getByRole('link', { name: new RegExp(person.email) }).click()
  await expect(page.getByRole('heading', { name: 'Asha Rao' })).toBeVisible()
  // Support cannot make admins.
  await expect(main(page).getByLabel('Admin role')).toHaveCount(0)

  await page.getByRole('button', { name: 'Close the account' }).click()
  await page.getByLabel(/Why\?/).fill('Test of closing')
  await page.getByRole('button', { name: 'Close it' }).click()
  await expect(main(page).getByText('Closed because: Test of closing')).toBeVisible()
  await theirs.goto('/habits')
  await expect(theirs).toHaveURL(/\/login/)
  await theirs.getByLabel('Email').fill(person.email)
  await theirs.getByLabel('Password', { exact: true }).fill(person.password)
  await theirs.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(theirs.getByText('This account has been closed')).toBeVisible()

  await page.getByRole('button', { name: 'Open the account again' }).click()
  await expect(main(page).getByText('Closed because')).toHaveCount(0)
  await theirs.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(theirs).toHaveURL(/\/habits/)
  await theirs.context().close()

  // Support has nothing to do with the blog.
  await page.goto('/admin/blog')
  await expect(page).toHaveURL(/\/admin$/)
})

test('write a post, publish it, change it and take it offline', async ({ page }) => {
  test.setTimeout(60_000)
  await admin(page, 'editor')
  const title = `Walk first ${Date.now()}`
  await page.goto('/admin/blog/new')
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title)
  await expect(main(page).getByLabel(/^Address/)).toHaveValue(title.toLowerCase().replaceAll(' ', '-'))
  await main(page).getByLabel('Text', { exact: true }).fill('## Shoes on\n\nPut your **shoes** by the door.\n\n<script>document.title = "broken"</script>\n\n## Ten minutes\n\nThat is enough.')
  await page.getByRole('button', { name: 'Preview' }).click()
  await expect(page.getByRole('heading', { name: 'Shoes on' })).toBeVisible()
  await page.getByRole('button', { name: 'Write' }).click()
  await page.getByRole('button', { name: 'Save the draft' }).click()
  await expect(page).toHaveURL(/\/admin\/blog\/[0-9a-f-]{36}/)
  await expect(page.getByRole('status')).toContainText('Saved')

  const slug = title.toLowerCase().replaceAll(' ', '-')
  expect((await page.request.get(`/blog/${slug}`)).status()).toBe(404)
  await main(page).getByLabel('Status').selectOption('now')
  await main(page).getByLabel(/^Summary/).fill('A short walk is a good start.')
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(main(page).getByText('Published.')).toBeVisible()
  await expect(main(page).getByLabel(/^Address/)).toHaveAttribute('readonly', '')

  const editor = page.url()
  await page.goto('/blog')
  await page.getByRole('link', { name: new RegExp(title) }).click()
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Shoes on' })).toBeVisible()
  await expect(page).toHaveTitle(new RegExp(title))
  for (const path of ['/feed.xml', '/atom.xml', '/sitemap.xml']) expect(await (await page.request.get(path)).text()).toContain(`/blog/${slug}`)

  await page.goto(editor)
  await main(page).getByLabel('Status').selectOption('draft')
  await page.getByRole('button', { name: 'Take offline' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Take offline' }).click()
  await expect(main(page).getByText('Saved as a draft.')).toBeVisible()
  expect((await page.request.get(`/blog/${slug}`)).status()).toBe(404)
  // An editor sees no users, on the page or behind it.
  expect((await page.request.get('/api/admin/subscribers')).status()).toBe(403)
})

test('answer a message, from the app and from the contact page', async ({ page, browser }) => {
  test.setTimeout(60_000)
  const person = newPerson()
  const theirs = await (await browser.newContext({ extraHTTPHeaders: address() })).newPage()
  await signUp(theirs, person)
  // The old address opens the pop-up. What was written is still there after closing it.
  await theirs.goto('/feedback')
  const popup = theirs.getByRole('dialog', { name: 'Feedback' })
  await popup.getByText('Something is broken').click()
  await popup.getByLabel('What did you do, and what happened then?').fill('The timer')
  await expect(popup.getByRole('button', { name: 'Send', exact: true })).toBeDisabled()
  await theirs.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(theirs).toHaveURL(/\/settings$/)
  await main(theirs).getByRole('button', { name: 'Feedback', exact: true }).click()
  await expect(theirs.getByLabel('What did you do, and what happened then?')).toHaveValue('The timer')
  await theirs.getByLabel('What did you do, and what happened then?').fill(`The timer stops, says ${person.email}`)
  await theirs.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(theirs.getByText('Thank you, we have it')).toBeVisible()
  await theirs.context().close()

  await admin(page, 'owner')
  await page.goto('/admin/messages')
  await main(page).getByRole('link', { name: new RegExp(person.email) }).click()
  await main(page).getByLabel('Your answer').fill('Thank you.\n\nIt is fixed now.')
  await page.getByRole('button', { name: 'Send the answer' }).click()
  await expect(page.getByRole('heading', { name: 'Your answer' })).toBeVisible()
  const email = (await outside()).emails.find((mail) => mail.to.includes(person.email) && mail.subject.startsWith('Our answer'))
  expect(email!.text).toContain('It is fixed now.')
  expect(email!.text).toContain('The timer stops')

  await page.goto('/admin/health')
  await expect(main(page).getByText('Answered a message').first()).toBeVisible()
  await page.getByRole('button', { name: 'Send a test email' }).click()
  await expect(page.getByRole('status')).toContainText('Sent.')
})

test('the newsletter: ask, confirm, download, stop', async ({ page }) => {
  test.setTimeout(60_000)
  const { email } = newPerson()
  await page.goto('/newsletter')
  await main(page).getByLabel('Email address').fill(email)
  await main(page).getByRole('button', { name: 'Subscribe' }).click()
  await expect(main(page).getByText('Check your email')).toBeVisible()
  const link = /\/newsletter\?token=\S+/.exec((await outside()).emails.find((mail) => mail.to.includes(email))!.text)![0]
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'You are on the list' })).toBeVisible()

  await admin(page, 'support')
  await page.goto('/admin/newsletter')
  await expect(main(page).getByText(email)).toBeVisible()
  const list = await (await page.request.get('/api/admin/subscribers')).text()
  const row = list.split('\n').find((line) => line.includes(email))!
  await page.goto(/\/unsubscribe\?token=[^\s,"]+/.exec(row)![0])
  await page.getByRole('button', { name: 'Unsubscribe' }).click()
  await expect(page.getByRole('heading', { name: 'You are unsubscribed' })).toBeVisible()
})

test('nobody else gets in', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/login/)
  await signUp(page, newPerson())
  for (const path of ['/admin', '/admin/users', '/admin/health']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/dashboard/)
  }
  expect((await page.request.get('/api/admin/subscribers')).status()).toBe(403)
  expect((await page.request.post('/api/admin/posts', { data: {} })).status()).toBe(403)
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)
})
