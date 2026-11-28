import { expect, test } from '@playwright/test';
import { baseURL } from './helpers.mjs';

const representativeRoutes = [
	'/',
	'/shop/',
	'/product-category/microsoft-office/',
	'/product/microsoft-office-2024-ltsc-professional-plus/',
	'/cart/',
	'/checkout/',
	'/my-account/',
	'/articles/',
	'/reviews/',
	'/faq/',
	'/download/',
	'/distribution/',
	'/how-to-buy/',
	'/obmen-i-vozvrat/',
	'/privacy/',
	'/offer/',
	'/terms/',
];

function isSafeReadOnlyLink(url) {
	if (url.origin !== new URL(baseURL).origin) return false;
	if (/\/wp-admin\/|\/wp-login\.php/iu.test(url.pathname)) return false;
	if (/(?:add-to-cart|remove_item|customer-logout|download_file|order-pay|wc-ajax)/iu.test(url.href)) return false;
	return true;
}

test('shared templates expose no broken same-origin links', async ({ page, request }, testInfo) => {
	test.setTimeout(240_000);
	const links = new Set();
	const failures = [];

	for (const route of representativeRoutes) {
		const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
		if (!response || response.status() >= 400) {
			failures.push(`${response?.status() ?? 'No response'} ${route}`);
			continue;
		}
		const hrefs = await page.locator('a[href]').evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
		for (const href of hrefs) {
			const url = new URL(href);
			url.hash = '';
			if (isSafeReadOnlyLink(url)) links.add(url.href);
		}
	}

	const urls = [...links];
	for (let offset = 0; offset < urls.length; offset += 3) {
		const results = await Promise.all(urls.slice(offset, offset + 3).map(async (href) => {
			try {
				const response = await request.get(href, { failOnStatusCode: false, timeout: 20_000 });
				const status = response.status();
				await response.dispose();
				return status >= 400 ? `${status} ${href}` : null;
			} catch (error) {
				return `${href}: ${error.message.split('\n')[0]}`;
			}
		}));
		failures.push(...results.filter(Boolean));
	}

	await testInfo.attach('internal-link-inventory', {
		body: JSON.stringify({ checked: links.size, failures }, null, 2),
		contentType: 'application/json',
	});
	expect(failures, 'same-origin links must resolve without HTTP errors').toEqual([]);
});
