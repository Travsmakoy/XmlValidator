// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html'], ['list'], ['allure-playwright', { outputFolder: 'allure-results' }]],
  use: {
    trace: 'on-first-retry',
    baseURL: 'http://192.168.1.207:8108',
  },
  projects: [
    {
      name: 'api-tests',
      testMatch: '**/*.spec.js',
    },
  ],
});
