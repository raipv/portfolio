/* eslint-env node */
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('Verify that the homepage displays portfolio content and section navigation', async ({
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
  await expect(page.locator('#year')).toHaveText(
    String(new Date().getFullYear())
  );
});

test('Verify that the profile image loads and the CV is available as a PDF', async ({
  page,
  request,
}) => {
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

test('Verify that the profile portrait is brighter, circular, and smaller across screen sizes', async ({
  page,
}) => {
  const profileImage = page.locator('#profileImage');

  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 375, height: 812 },
  ]) {
    await page.setViewportSize(viewport);

    const imageStyle = await profileImage.evaluate((image) => {
      const { borderRadius, filter } = getComputedStyle(image);
      const { width, height } = image.getBoundingClientRect();
      return { borderRadius, filter, width, height };
    });

    expect(imageStyle.borderRadius).toBe('50%');
    expect(imageStyle.filter).toContain('brightness(1.08)');
    expect(imageStyle.width).toBeGreaterThan(280);
    expect(imageStyle.width).toBeLessThan(480);
    expect(imageStyle.width).toBeCloseTo(imageStyle.height, 0);
  }
});

test('Verify that decorative lines and the extra portrait ring are removed', async ({
  page,
}) => {
  await expect(page.locator('.hero')).toHaveCSS('background-image', 'none');
  await expect(page.locator('.portrait-frame')).toBeVisible();

  const ringContent = await page
    .locator('.portrait-frame')
    .evaluate((frame) => getComputedStyle(frame, '::before').content);
  expect(ringContent).toBe('none');
});

test.describe('Mobile touch interactions', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 393, height: 873 },
  });

  test('Verify that the Explore my work button stays yellow after touch on mobile', async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.setItem('theme', 'dark'));
    await page.reload();

    const exploreLink = page.getByRole('link', { name: /Explore my work/ });
    const yellow = 'rgb(216, 241, 109)';

    expect(
      await page.evaluate(() => window.matchMedia('(hover: none)').matches)
    ).toBe(true);
    await expect(exploreLink).toHaveCSS('background-color', yellow);
    await exploreLink.tap();
    await expect(page).toHaveURL(/#projects$/);
    await expect(exploreLink).toHaveCSS('background-color', yellow);
    await exploreLink.hover();
    await expect(exploreLink).toHaveCSS('background-color', yellow);
  });
  test('Verify that the Download CV button returns to its original color after touch on mobile', async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.setItem('theme', 'dark'));
    await page.reload();

    const cvLink = page.getByRole('link', { name: /Download CV/ });
    const originalColors = await cvLink.evaluate((link) => {
      const style = getComputedStyle(link);
      return {
        backgroundColor: style.backgroundColor,
        borderColor: style.borderTopColor,
        color: style.color,
      };
    });

    expect(
      await page.evaluate(() => window.matchMedia('(hover: none)').matches)
    ).toBe(true);
    const downloadPromise = page.waitForEvent('download');
    await cvLink.tap();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('Gururaj-Rai-CV.pdf');

    await expect(cvLink).toHaveCSS(
      'background-color',
      originalColors.backgroundColor
    );
    await expect(cvLink).toHaveCSS(
      'border-top-color',
      originalColors.borderColor
    );
    await expect(cvLink).toHaveCSS('color', originalColors.color);
    await cvLink.hover();
    await expect(cvLink).toHaveCSS(
      'background-color',
      originalColors.backgroundColor
    );
    await expect(cvLink).toHaveCSS(
      'border-top-color',
      originalColors.borderColor
    );
    await expect(cvLink).toHaveCSS('color', originalColors.color);
  });
});

test('Verify that the theme toggle changes the theme and preserves it after reload', async ({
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

test('Verify that the theme follows system preference until the visitor chooses a theme', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.evaluate(() => localStorage.removeItem('theme'));
  await page.reload();

  const body = page.locator('body');
  const toggle = page.locator('#themeToggle');
  await expect(body).toHaveAttribute('data-theme', 'dark');

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(body).toHaveAttribute('data-theme', 'light');

  await toggle.click();
  await expect(body).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(body).toHaveAttribute('data-theme', 'dark');
});

test('Verify that the Updates dialog displays the latest update and closes with its button', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog', { name: 'Updates' });

  await page.getByRole('button', { name: 'Updates' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Open to work');

  await dialog.getByRole('button', { name: 'Close updates' }).click();
  await expect(dialog).not.toBeVisible();
});

test('Verify that the keyboard skip link moves focus to the main content', async ({
  page,
}) => {
  const skipLink = page.getByRole('link', { name: 'Skip to content' });

  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('Verify that scrolling makes deferred page sections visible', async ({
  page,
}) => {
  const aboutCopy = page.locator('.about-copy.reveal');

  await page.locator('#about').scrollIntoViewIfNeeded();
  await expect(aboutCopy).toHaveClass(/is-visible/);
});

test('Verify that the page has no horizontal overflow at mobile, tablet, and desktop widths', async ({
  page,
}) => {
  for (const width of [320, 360, 375, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );

    expect(hasHorizontalOverflow, `viewport width ${width}`).toBe(false);
  }
});
