import { test, expect } from '@playwright/test'

test.describe('Public Pages', () => {
  test('should load homepage', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/habit|daily/i)
  })

  test('should have working navigation', async ({ page }) => {
    await page.goto('/')
    
    // Check for login/signup links
    const loginLink = page.getByRole('link', { name: /log ?in/i }).first()
    const signupLink = page.getByRole('link', { name: /sign ?up|start free/i }).first()
    
    // At least one should be visible
    const hasAuth = await loginLink.isVisible() || await signupLink.isVisible()
    expect(hasAuth).toBeTruthy()
  })
})
