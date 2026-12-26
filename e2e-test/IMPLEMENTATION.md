# Portfolio E2E smoke suite

## Purpose

This suite checks the portfolio's core browser behavior before changes are
merged into the production `prd` branch. It runs Chromium against the current
repository files served locally; it does not deploy the site or test the live
site unless `BASE_URL` is explicitly set.

## Files and responsibilities

| File                                | Purpose                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `package.json`                      | Root-level `npm run test:e2e` shortcut.                                                                                              |
| `.gitignore`                        | Excludes generated Playwright `test-results` and `playwright-report` output.                                                         |
| `e2e-test/package.json`             | Isolated test package, with `test` and `test:headed` scripts and the `@playwright/test` and `http-server` development dependencies.  |
| `e2e-test/package-lock.json`        | Pins the full E2E dependency tree so local and GitHub Actions installs are repeatable with `npm ci`.                                 |
| `e2e-test/playwright.config.js`     | Configures Chromium, base URL, traces on failure, JSON/list reporters, test parallelism/retries, and the temporary local web server. |
| `e2e-test/tests/smoke.spec.js`      | Contains the five user-facing smoke checks listed below.                                                                             |
| `e2e-test/tests/regression.spec.js` | Adds detailed regression coverage for navigation/contact links, theme accessibility and persistence, and Updates dialog behavior.    |
| `e2e-test/README.md`                | Short installation and run instructions.                                                                                             |
| `.github/workflows/e2e-smoke.yml`   | Runs the suite for PRs targeting `prd`, manual dispatch, and a daily production check; optionally notifies Slack.                    |
| `.github/workflows/static.yml`      | Existing GitHub Pages deployment workflow; it deploys on pushes to `prd`. It is separate from the smoke test workflow.               |

## Smoke test coverage

1. **Homepage and navigation:** verifies the document title, main heading,
   navigation, and the About, Skills, Experience, and Contact sections.
2. **Profile image and CV:** checks that the portrait loads and the CV returns a
   successful response with a PDF content type.
3. **Theme preference:** toggles the theme and verifies the selected theme is
   retained after reloading.
4. **Updates dialog:** opens the Updates dialog, confirms the current update is
   shown, and closes the dialog.
5. **Mobile layout:** sets a 375-pixel viewport and checks for horizontal
   overflow.

## Detailed regression coverage

The regression spec adds these deeper checks:

1. **Navigation and contact actions:** follows each primary navigation link,
   verifies its destination section, and checks the CV download, email, GitHub,
   and LinkedIn targets.
2. **Theme state:** checks that the toggle's accessible label, pressed state,
   body theme, and browser theme color stay in sync and persist across reloads.
3. **Primary action buttons:** verifies that Explore my work, Download CV, and
   Send message use the same design and have at least 4.5:1 text contrast in
   both light and dark themes; it also checks at least 3:1 contrast between
   Send message and the footer background.
4. **Updates and visit tracking:** verifies the current update and indicator
   state, checks dismissal with Escape and the close button, and confirms a
   visit is recorded only when the Updates button is clicked.

## Install and run locally

Run these commands from the repository root. Install dependencies and the
Chromium browser once per machine:

```powershell
npm --prefix e2e-test ci
npm --prefix e2e-test exec playwright install chromium
```

Run the headless suite:

```powershell
npm run test:e2e
```

To see Chromium while the tests run:

```powershell
npm --prefix e2e-test run test:headed
```

To use Playwright's interactive test runner, change into `e2e-test` and run:

```powershell
cd e2e-test
npx playwright test --ui
```

## Local server and test target

When `BASE_URL` is not set, Playwright starts `http-server` automatically with
the repository root (`..` from `e2e-test`) as its document root. It listens at
`http://127.0.0.1:4173`, disables caching, and is shut down after the test run.
This means a pull request tests its checked-out files rather than a previously
deployed production copy.

To point the suite at an already-running site, set `BASE_URL` before invoking
Playwright. When it is set, the configured local server is not started. For
example, in PowerShell:

```powershell
$env:BASE_URL = "https://raipv.github.io/portfolio/"
npm --prefix e2e-test test
Remove-Item Env:BASE_URL
```

The default Playwright run is headless. Use `test:headed` or the UI command
above for a visible browser. Tests use isolated browser contexts; they do not
change production data.

## GitHub Actions behavior

The `Portfolio E2E smoke tests` workflow:

1. Starts for a pull request whose base branch is `prd`, manual dispatch, or
   the daily schedule.
2. Checks out the pull request's code and uses Node.js 20.
3. Runs `npm ci` inside `e2e-test` using its lockfile.
4. Installs Chromium and the Linux packages needed by Chromium.
5. Runs only `tests/smoke.spec.js` for pull requests. Scheduled and manual runs
   execute both the smoke and detailed regression specs. Playwright starts the
   local static server except for scheduled production checks.
6. Always runs the Slack notification step. If `SLACK_WEBHOOK_URL` is
   configured, it posts the job result, pass/fail/flaky/skipped counts, branch,
   target, and Actions run link; if the secret is missing, it logs a skip
   message and leaves the test result unchanged.
7. Runs daily at 7:00 AM India Standard Time (01:30 UTC). Scheduled runs
   execute both specs against the live GitHub Pages site. PR runs execute only
   the smoke spec against the checked-out code; manual runs execute both specs
   against the selected branch.

### Configure the Slack notification

The Slack channel URL is not an Incoming Webhook URL. Create or enable an
Incoming Webhook in Slack and authorize it for the `#e2e` channel. In the
GitHub repository, add the generated webhook URL as an Actions repository
secret named `SLACK_WEBHOOK_URL` under **Settings → Secrets and variables →
Actions**. Do not put the webhook URL in the workflow, documentation, or source
control.

The workflow sends a short text message with the job status, branch, and a link
to its Actions run. The webhook chooses the destination channel. No channel ID
or Slack credential is stored in the repository. Pull requests from forks do
not receive repository secrets, so Slack notification will be skipped for
those runs.

This workflow only reports test results; it does not publish to GitHub Pages.
The separate Pages workflow deploys when code is pushed to `prd`. A passing
workflow is not automatically a merge restriction: configure repository
branch protection/rulesets to require the smoke-test status check if failed
tests must block merging.

The workflow file must be committed and pushed to GitHub before GitHub Actions
can run it. The PR workflow will only be available to a PR after GitHub has
recognized the workflow on the repository's default branch.

## Results, traces, and current verification

The workflow prints the test results in its Actions log. Playwright is
configured to retain a trace on failure; generated `test-results/` and
`playwright-report/` folders are ignored by Git. The workflow currently does
not upload test traces as downloadable Actions artifacts.

The initial local verification completed with all five tests passing after a
clean `npm ci` install. The install reported zero dependency vulnerabilities.
