import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';

export default defineConfig({
	testDir: './tests/e2e',
	outputDir: './test-results',
	fullyParallel: false,
	forbidOnly: true,
	retries: 0,
	workers: 1,
	timeout: 120_000,
	expect: { timeout: 10_000 },
	reporter: [
		['list'],
		['html', { outputFolder: process.env.ITSOFT_PLAYWRIGHT_REPORT || 'playwright-report', open: 'never' }],
	],
	use: {
		baseURL,
		channel: 'chrome',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'off',
		ignoreHTTPSErrors: true,
	},
	projects: [
		{
			name: 'desktop-chromium',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
		},
		{
			name: 'desktop-1280',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
		},
		{
			name: 'tablet-768',
			use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } },
		},
		{
			name: 'mobile-chromium',
			use: {
				...devices['Desktop Chrome'],
				viewport: { width: 390, height: 844 },
				isMobile: true,
				hasTouch: true,
				deviceScaleFactor: 1,
			},
		},
	],
});
