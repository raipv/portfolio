/* eslint-env node */
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('homepage shows portfolio content and section navigation', async ({
  page,
}) => {
  await expect(page).toHaveTitle(/Gururaj Rai/);
  await expect(
    page.getByRole('heading', { name: 'Gururaj Rai', level: 1 })
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' })
  ).toContainText('Experience');
  await expect(page.locator('#about')).toBeAttached();
  await expect(page.locator('#skills')).toBeAttached();
  await expect(page.locator('#projects')).toBeAttached();
  await expect(page.locator('#contact')).toBeAttached();
});

test('profile image and CV are available', async ({ page, request }) => {
  await expect(page.locator('#profileImage')).toBeVisible();
  await expect
    .poll(() =>
      page.locator('#profileImage').evaluate((image) => image.naturalWidth)
    )
    .toBeGreaterThan(0);

  const cvResponse = await request.get('./Gururaj-Rai-CV.pdf');
  expect(cvResponse.ok()).toBeTruthy();
  expect(cvResponse.headers()['content-type']).toContain('application/pdf');
});

test('theme toggle switches theme and keeps the selected theme after reload', async ({
  page,
}) => {
  await page.evaluate(() => localStorage.removeItem('theme'));
  await page.reload();

  const currentTheme = await page.locator('body').getAttribute('data-theme');
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

  await page.locator('#themeToggle').click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', nextTheme);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', nextTheme);
});

test('Updates dialog opens and closes', async ({ page }) => {
  const dialog = page.getByRole('dialog', { name: 'Updates' });

  await page.getByRole('button', { name: 'Updates' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Open to work');

  await dialog.getByRole('button', { name: 'Close updates' }).click();
  await expect(dialog).not.toBeVisible();
});

test('mobile layout has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });

  const hasHorizontalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );

  expect(hasHorizontalOverflow).toBe(false);
});
