import { test, expect } from './fixtures/auth';

test('app shell renders at root route', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();
  await expect(page).toHaveTitle(/Billing App/);
});

test('unknown route shows not-found content', async ({ page }) => {
  await page.goto('/some/unknown/client/route');
  await expect(page.getByTestId('not-found')).toBeVisible();
});
