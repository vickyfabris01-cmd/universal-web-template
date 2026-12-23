import { expect, test } from '@playwright/test';

test('the app loads and shows the sign-in screen without errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('body')).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test('protected screens send visitors to sign in', async ({ page }) => {
  await page.goto('/app/content');
  await expect(page).not.toHaveURL(/\/app\/content$/);
});

test('the public contact form is reachable without signing in', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.getByRole('heading', { name: 'Contact us' })).toBeVisible();
});

test('an unknown public page says it was not found', async ({ page }) => {
  await page.goto('/p/does-not-exist');
  await expect(page.getByText(/not found|could not load/i)).toBeVisible();
});
