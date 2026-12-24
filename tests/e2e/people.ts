import { randomBytes } from 'node:crypto'
import { expect, type Page } from '@playwright/test'

export interface SentEmail { to: string | string[]; subject: string; text: string }
export const outside = async (): Promise<{ database: string; emails: SentEmail[] }> => (await fetch('http://127.0.0.1:3101')).json()

export const newPerson = () => ({ email: `${randomBytes(6).toString('hex')}@example.com`, password: randomBytes(9).toString('hex') })
export type Person = ReturnType<typeof newPerson>

export async function signUp(page: Page, person: Person) {
  await page.goto('/signup')
  await page.getByLabel('Your name').fill('Asha Rao')
  await page.getByLabel('Email').fill(person.email)
  await page.getByLabel('Password', { exact: true }).fill(person.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}
// Tries are limited for each address, so every test comes from its own.
export const address = () => ({ 'x-real-ip': `2001:db8::${randomBytes(2).toString('hex')}:${randomBytes(2).toString('hex')}` })

export const main = (page: Page) => page.getByRole('main')
/** The card with today's habits, or those of the day it was moved to. */
export const today = (page: Page) => page.getByRole('region', { name: /^(Today|Yesterday|\w{3}, )/ })
export const month = (page: Page) => page.getByRole('region', { name: 'Month', exact: true })
export const tick = (page: Page, name: string) => today(page).getByRole('button', { name: `${name}, done` })

/** A new person with these habits, looking at their dashboard. */
export async function start(page: Page, habits: string[]) {
  await signUp(page, newPerson())
  for (const name of habits) await main(page).getByRole('button', { name: new RegExp(`^${name}`) }).click()
  await main(page).getByRole('button', { name: /^Next/ }).click()
  await main(page).getByRole('button', { name: 'Start', exact: true }).click()
  await main(page).getByRole('button', { name: 'Not yet, show my dashboard' }).click()
  await expect(month(page)).toBeVisible()
}
