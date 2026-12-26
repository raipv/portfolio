/* eslint-env node */
const { test, expect } = require('@playwright/test');

const contrastRatio = (foreground, background) => {
  const luminance = (color) => {
    const channels = color
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map((channel) => {
        const normalized = Number(channel) / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  );
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.PORTFOLIO_BACKEND = {
      supabaseUrl: 'https://test-project.supabase.co',
      supabasePublishableKey: 'sb_publishable_test_key_for_e2e',
      enabled: false,
    };
  });
  await page.goto('./');
});

test('Verify that primary navigation and contact links reach their correct destinations', async ({
  page,
}) => {
  const sections = [
    ['About', 'about', '#aboutHeading'],
    ['Skills', 'skills', '#skillsHeading'],
    ['Experience', 'projects', '#projectsHeading'],
    ['Contact', 'contact', '#contactHeading'],
  ];
  const navigation = page.getByRole('navigation', {
    name: 'Main navigation',
  });

  for (const [label, section, heading] of sections) {
    await navigation.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${section}$`));
    await expect(page.locator(heading)).toBeVisible();
  }

  await page.getByRole('link', { name: /Explore my work/ }).click();
  await expect(page).toHaveURL(/#projects$/);

  const cvLink = page.getByRole('link', { name: /Download CV/ });
  await expect(cvLink).toHaveAttribute('href', 'Gururaj-Rai-CV.pdf');
  await expect(cvLink).toHaveAttribute('download', 'Gururaj-Rai-CV.pdf');
  await expect(page.locator('#emailLink')).toHaveAttribute(
    'href',
    'mailto:gururajraipv98@gmail.com'
  );
  await expect(page.locator('#githubLink')).toHaveAttribute(
    'href',
    'https://github.com/raipv'
  );
  await expect(page.locator('#linkedinLink')).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/raipv/'
  );
});

test('Verify that the contact form opens as a popup and stays unavailable until a backend is configured', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog', { name: 'Send a message' });
  const openButton = page.locator('#contactFormOpen');

  await expect(dialog).not.toBeVisible();
  await expect(page.locator('#contactFormOpen')).toHaveAttribute(
    'aria-expanded',
    'false'
  );
  await openButton.click();
  await expect(dialog).toBeVisible();
  await expect(page.locator('#contactFormOpen')).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await expect(page.locator('#contactName')).toBeFocused();
  await expect(dialog).toBeInViewport();
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message' })).toBeVisible();
  await expect(
    page.locator('#contactForm button[type="submit"]')
  ).toBeDisabled();
  await expect(page.locator('#contactFormStatus')).toContainText(
    'being set up'
  );

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(openButton).toHaveAttribute('aria-expanded', 'false');
  await expect(openButton).toBeFocused();
});

test('Verify that the bottom Send message button reveals the existing contact form', async ({
  page,
}) => {
  const footer = page.locator('footer.site-footer');
  const openButton = footer.getByRole('button', { name: /Send message/ });
  const dialog = page.getByRole('dialog', { name: 'Send a message' });

  await openButton.scrollIntoViewIfNeeded();
  await expect(openButton).toBeInViewport();
  await expect(openButton).toHaveAttribute('aria-controls', 'contactDialog');
  await expect(openButton).toHaveAttribute('aria-expanded', 'false');

  await openButton.click();

  await expect(dialog).toBeVisible();
  await expect(openButton).toHaveAttribute('aria-expanded', 'true');
  await expect(dialog).toBeInViewport();
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message' })).toBeVisible();
});

test.describe('Mobile contact form', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 393, height: 873 },
  });

  test('Verify that tapping Send message opens an enabled contact form popup', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.PORTFOLIO_BACKEND = {
        supabaseUrl: 'https://test-project.supabase.co',
        supabasePublishableKey: 'sb_publishable_test_key_for_e2e',
        enabled: true,
      };
    });
    await page.reload();

    await page.locator('#contactFormOpen').tap();

    const dialog = page.getByRole('dialog', { name: 'Send a message' });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeEnabled();
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeEnabled();
    await expect(page.getByRole('textbox', { name: 'Message' })).toBeEnabled();
    await expect(
      page.locator('#contactForm button[type="submit"]')
    ).toBeEnabled();

    await page.locator('#contactFormCancel').tap();
    await expect(dialog).not.toBeVisible();
  });
});

test('Verify that the contact form requires the visitor consent checkbox', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.PORTFOLIO_BACKEND = {
      supabaseUrl: 'https://test-project.supabase.co',
      supabasePublishableKey: 'sb_publishable_test_key_for_e2e',
      enabled: true,
    };
  });
  let submissions = 0;
  await page.route(
    'https://test-project.supabase.co/functions/v1/submit-contact',
    async (route) => {
      submissions += 1;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    }
  );
  await page.reload();

  await page.locator('#contactFormOpen').click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Taylor Visitor');
  await page.getByRole('textbox', { name: 'Email' }).fill('taylor@example.com');
  await page.getByRole('textbox', { name: 'Message' }).fill('Hello there.');
  await page.locator('#contactForm button[type="submit"]').click();

  expect(submissions).toBe(0);
  await expect(page.locator('#contactConsent')).not.toBeChecked();
});

test('Verify that a contact submission is sent and success is announced', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.PORTFOLIO_BACKEND = {
      supabaseUrl: 'https://test-project.supabase.co',
      supabasePublishableKey: 'sb_publishable_test_key_for_e2e',
      enabled: true,
    };
  });
  await page.route(
    'https://test-project.supabase.co/functions/v1/submit-contact',
    async (route) => {
      expect(route.request().headers().apikey).toBe(
        'sb_publishable_test_key_for_e2e'
      );
      expect(route.request().headers().authorization).toBeUndefined();
      expect(route.request().postDataJSON()).toEqual({
        name: 'Taylor Visitor',
        email: 'taylor@example.com',
        message: 'I would like to discuss a role.',
        website: '',
      });
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    }
  );
  await page.reload();

  await page.locator('#contactFormOpen').click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Taylor Visitor');
  await page.getByRole('textbox', { name: 'Email' }).fill('taylor@example.com');
  await page
    .getByRole('textbox', { name: 'Message' })
    .fill('I would like to discuss a role.');
  await page.getByLabel(/I agree that my name/).check();
  await page.locator('#contactForm button[type="submit"]').click();

  await expect(page.locator('#contactFormStatus')).toContainText(
    'Thanks for your message'
  );
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
});

test('Verify that a failed contact submission preserves entered values', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.PORTFOLIO_BACKEND = {
      supabaseUrl: 'https://test-project.supabase.co',
      supabasePublishableKey: 'sb_publishable_test_key_for_e2e',
      enabled: true,
    };
  });
  await page.route(
    'https://test-project.supabase.co/functions/v1/submit-contact',
    (route) =>
      route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unable to save this message.' }),
      })
  );
  await page.reload();

  await page.locator('#contactFormOpen').click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Taylor Visitor');
  await page.getByRole('textbox', { name: 'Email' }).fill('taylor@example.com');
  await page
    .getByRole('textbox', { name: 'Message' })
    .fill('Please contact me.');
  await page.getByLabel(/I agree that my name/).check();
  await page.locator('#contactForm button[type="submit"]').click();

  await expect(page.locator('#contactFormStatus')).toContainText(
    'could not be sent'
  );
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(
    'Taylor Visitor'
  );
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue(
    'taylor@example.com'
  );
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(
    'Please contact me.'
  );
});

test('Verify that page views are recorded only after analytics consent', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.PORTFOLIO_BACKEND = {
      supabaseUrl: 'https://test-project.supabase.co',
      supabasePublishableKey: 'sb_publishable_test_key_for_e2e',
      enabled: true,
    };
  });
  await page.evaluate(() =>
    localStorage.removeItem('portfolio-analytics-consent')
  );
  let recordedVisits = 0;
  await page.route(
    'https://test-project.supabase.co/functions/v1/track-visit',
    async (route) => {
      recordedVisits += 1;
      expect(route.request().headers().apikey).toBe(
        'sb_publishable_test_key_for_e2e'
      );
      expect(route.request().headers().authorization).toBeUndefined();
      expect(route.request().postDataJSON()).toEqual({ pagePath: '/' });
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    }
  );
  await page.reload();

  await expect(page.locator('#analyticsConsent')).toBeVisible();
  expect(recordedVisits).toBe(0);
  await page.getByRole('button', { name: 'Allow analytics' }).click();
  await expect(page.locator('#analyticsConsent')).toBeHidden();
  await expect.poll(() => recordedVisits).toBe(1);

  await page.getByRole('button', { name: 'Privacy settings' }).click();
  await expect(page.locator('#analyticsConsent')).toBeVisible();
});

test('Verify that theme changes update visual, accessible, and browser theme-color states across reloads', async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem('theme', 'light'));
  await page.reload();

  const toggle = page.locator('#themeToggle');
  const body = page.locator('body');
  const themeColor = page.locator('meta[name="theme-color"]');

  await expect(body).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark theme');
  await expect(themeColor).toHaveAttribute('content', '#f2f5ef');

  await toggle.click();
  await expect(body).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch to light theme');
  await expect(themeColor).toHaveAttribute('content', '#17231f');

  await page.reload();
  await expect(body).toHaveAttribute('data-theme', 'dark');

  await toggle.click();
  await expect(body).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(body).toHaveAttribute('data-theme', 'light');
});

test('Verify that the three primary actions share a visible design in light and dark themes', async ({
  page,
}) => {
  const buttons = [
    page.getByRole('link', { name: /Explore my work/ }),
    page.getByRole('link', { name: /Download CV/ }),
    page.locator('#contactFormOpen'),
  ];

  for (const theme of ['light', 'dark']) {
    await page.evaluate((selectedTheme) => {
      localStorage.setItem('theme', selectedTheme);
    }, theme);
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-theme', theme);

    const styles = await Promise.all(
      buttons.map((button) =>
        button.evaluate((element) => {
          const style = getComputedStyle(element);

          return {
            display: style.display,
            backgroundColor: style.backgroundColor,
            color: style.color,
            border: style.border,
            borderRadius: style.borderRadius,
            minHeight: style.minHeight,
            gap: style.gap,
            padding: style.padding,
            fontFamily: style.fontFamily,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            lineHeight: style.lineHeight,
          };
        })
      )
    );

    for (const style of styles) {
      expect(style).toEqual(styles[0]);
      expect(
        contrastRatio(style.color, style.backgroundColor)
      ).toBeGreaterThanOrEqual(4.5);
    }

    const footerBackground = await page
      .locator('footer.site-footer')
      .evaluate((footer) => getComputedStyle(footer).backgroundColor);
    expect(
      contrastRatio(styles[2].backgroundColor, footerBackground)
    ).toBeGreaterThanOrEqual(3);
  }
});

test('Verify that the Updates dialog shows the current update and closes with Escape or its button', async ({
  page,
}) => {
  const openButton = page.getByRole('button', { name: 'Updates' });
  const updatesDot = page.locator('#updatesDot');
  const dialog = page.getByRole('dialog', { name: 'Updates' });

  await expect(updatesDot).not.toHaveClass(/is-hidden/);
  await openButton.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.update-date')).toHaveText('NOV 2026');
  await expect(dialog.locator('.update-item h3')).toHaveText('Open to work');
  await expect(dialog).toContainText('QA Engineer role in Mangalore');
  await expect(updatesDot).toHaveClass(/is-hidden/);

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(openButton).toBeFocused();

  await openButton.click();
  await dialog.getByRole('button', { name: 'Close updates' }).click();
  await expect(dialog).not.toBeVisible();
});

test('Verify that clicking the Updates dialog backdrop closes it', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog', { name: 'Updates' });

  await page.getByRole('button', { name: 'Updates' }).click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(dialog).not.toBeVisible();
});

test('Verify that the Updates dialog shows an empty message when no updates are published', async ({
  page,
}) => {
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') {
      await route.continue();
      return;
    }

    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({
      response,
      body: html.replace(
        /<ul class="updates-list" id="updatesList">[\s\S]*?<\/ul>/,
        '<ul class="updates-list" id="updatesList"></ul>'
      ),
    });
  });
  await page.goto('./?empty-updates');

  const updatesDot = page.locator('#updatesDot');
  const dialog = page.getByRole('dialog', { name: 'Updates' });
  await expect(page.locator('#updatesList .update-item')).toHaveCount(0);
  await expect(updatesDot).toHaveClass(/is-hidden/);
  await page.getByRole('button', { name: 'Updates' }).click();
  await expect(dialog).toBeVisible();
  await expect(page.locator('#updatesList')).toBeHidden();
  await expect(page.locator('#updatesEmpty')).toBeVisible();
});
