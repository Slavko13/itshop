import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import nodePath from 'node:path';
import { baseURL, discoverPublicUrls, horizontalOverflow, waitForStablePage } from './helpers.mjs';

const discoveredUrls = await discoverPublicUrls();
const requestedLimit = Number(process.env.ITSOFT_SMOKE_LIMIT || 0);
const publicUrls = requestedLimit > 0 ? discoveredUrls.slice(0, requestedLimit) : discoveredUrls;
const localOrigin = new URL(baseURL).origin;

await mkdir(nodePath.resolve('artifacts/redesign'), { recursive: true });
await writeFile(
	nodePath.resolve('artifacts/redesign/public-url-inventory.json'),
	`${JSON.stringify({ generatedAt: new Date().toISOString(), baseURL, count: discoveredUrls.length, urls: discoveredUrls }, null, 2)}\n`,
);

for (const url of publicUrls) {
	const path = `${new URL(url).pathname}${new URL(url).search}`;
	test(`public URL ${path}`, async ({ page }, testInfo) => {
		const pageErrors = [];
		const consoleErrors = [];
		const failedLocalResources = [];
		const failedLocalHttpResponses = [];

		page.on('pageerror', (error) => pageErrors.push(error.message));
		page.on('console', (message) => {
			if (message.type() === 'error' && !/favicon\.ico/iu.test(message.text())) {
				consoleErrors.push(message.text());
			}
		});
		page.on('response', (resource) => {
			const parsed = new URL(resource.url());
			if (parsed.origin !== localOrigin || resource.status() < 400 || parsed.pathname === '/favicon.ico') return;
			failedLocalHttpResponses.push(`${resource.status()} ${resource.request().method()} ${parsed.pathname}${parsed.search}`);
		});
		page.on('requestfailed', (request) => {
			if (new URL(request.url()).origin === localOrigin && !/ERR_ABORTED/iu.test(request.failure()?.errorText || '')) {
				failedLocalResources.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || ''}`);
			}
		});

		const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
		expect(response, 'navigation must have a response').not.toBeNull();
		expect(response.status(), 'public sitemap URL must not return an error').toBeLessThan(400);
		await waitForStablePage(page);

		await expect(page.locator('body')).toBeVisible();
		const primaryContent = page.locator('main, #primary, .site-main, .home-main, .catalog, .product-page, .account-page, article');
		expect(await primaryContent.count(), 'page must expose its primary content').toBeGreaterThan(0);
		expect(await horizontalOverflow(page), 'page must not overflow horizontally').toBeLessThanOrEqual(1);
		expect(pageErrors, 'unexpected page errors').toEqual([]);
		expect(consoleErrors, 'unexpected console errors').toEqual([]);
		expect(failedLocalResources, 'failed same-origin resources').toEqual([]);
		expect([...new Set(failedLocalHttpResponses)], 'same-origin resources must not return HTTP errors').toEqual([]);

		await testInfo.attach('route-evidence', {
			body: JSON.stringify({ url: page.url(), status: response.status(), title: await page.title() }, null, 2),
			contentType: 'application/json',
		});
	});
}

test('sitemap contains a meaningful public route inventory', async () => {
	expect(discoveredUrls.length).toBeGreaterThan(40);
});
