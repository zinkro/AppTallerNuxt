import { test, expect } from '@playwright/test'

test.describe('Phase 2a - Ingreso', () => {
  test('page loads without auth', async ({ page }) => {
    await page.goto('https://localhost:63443/ingreso')

    // Should show the page title
    await expect(page.locator('h1')).toContainText('Ingreso de Vehículos', { timeout: 10000 })
  })

  test('page shows 5 step titles', async ({ page }) => {
    await page.goto('https://localhost:63443/ingreso')
    await page.waitForLoadState('networkidle')

    // Use more specific locators - step titles have a specific class
    await expect(page.locator('.form-container__step-title').first()).toBeVisible()
    
    // Count step titles - should be 5
    const stepTitles = page.locator('.form-container__step-title')
    await expect(stepTitles).toHaveCount(5)
    
    // Verify each step title with exact text
    await expect(page.getByText('Identificación', { exact: true })).toBeVisible()
    await expect(page.getByText('Tablero', { exact: true })).toBeVisible()
    await expect(page.getByText('Accesorios', { exact: true })).toBeVisible()
  })

  test('form has step content area', async ({ page }) => {
    await page.goto('https://localhost:63443/ingreso')
    await page.waitForLoadState('networkidle')

    // FormContainer should render
    const formContainer = page.locator('.form-container')
    await expect(formContainer).toBeVisible()
  })
})