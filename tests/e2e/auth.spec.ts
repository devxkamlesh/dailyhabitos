import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('should show login page', async ({ page }) => {
    await page.goto('/login')
    await expect(page).toHaveURL(/login/)
    await expect(page.getByRole('heading', { name: /sign in|log in|welcome/i })).toBeVisible()
  })

  test('should show signup page', async ({ page }) => {
    await page.goto('/signup')
    await expect(page).toHaveURL(/signup/)
    await expect(page.getByRole('heading', { name: /sign up|create|register/i })).toBeVisible()
  })

  test('should redirect unauthenticated users from dashboard', async ({ page }) => {
    await page.goto('/dashboard')
    // Should redirect to login
    await expect(page).toHaveURL(/login/)
  })

  test('should redirect unauthenticated users from admin', async ({ page }) => {
    await page.goto('/admin')
    // Should redirect to login
    await expect(page).toHaveURL(/login/)
  })
})
