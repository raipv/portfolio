# Portfolio E2E tests

The Playwright smoke and regression specs cover navigation, profile image and
CV, contact links and contact form behavior, visit tracking from the Updates
button, theme behavior, the Updates dialog, and a narrow mobile layout.

The regression suite also verifies that **Explore my work**, **Download CV**,
and **Send message** share the same primary-button design and maintain at least
4.5:1 text contrast in both light and dark themes. The Send message button also
maintains at least 3:1 contrast against the footer. The requirement is recorded
in the [business analysis](../BUSINESS_ANALYSIS.md).

## Run locally

From the repository root, install the E2E dependencies and Chromium once:

```sh
npm --prefix e2e-test install
npm --prefix e2e-test exec playwright install chromium
```

Then run the tests from the repository root:

```sh
npm run test:e2e
```

The test config starts a local static server automatically. To test an already
running or deployed site instead, set `BASE_URL` to its root URL; the config
will not start its own server in that case.

The GitHub Actions workflow runs only `smoke.spec.js` on pull requests targeting
`prd`. The daily scheduled run executes both the smoke and regression specs
against the live production site at 7:00 AM India Standard Time (UTC 01:30).
Manual runs execute both specs against the selected branch. When the
`SLACK_WEBHOOK_URL` repository Actions secret is configured, each workflow run
posts its status and pass/fail/flaky/skipped counts to the Slack channel
associated with that webhook.
