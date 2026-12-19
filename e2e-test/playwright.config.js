/* eslint-env node */
const { defineConfig } = require('@playwright/test');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173';

const config = {
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
};

if (!process.env.BASE_URL) {
  config.webServer = {
    command: 'npx http-server .. -p 4173 -c-1 --silent',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  };
}

module.exports = defineConfig(config);
