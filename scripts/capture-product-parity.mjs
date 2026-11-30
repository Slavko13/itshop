import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const baseURL = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
if (!['localhost', '127.0.0.1', '[::1]'].includes(baseURL.hostname)) {
	throw new Error('Product visual fixtures must be captured on the local storefront.');
}
const simple = '/product/microsoft-office-2024-ltsc-professional-plus/';
const variable = '/product/microsoft-office-2021-professional-plus/';
const states = [
	{ ids: ['1394-0', '13KB-0'], path: simple, reviews: 5 },
	{ ids: ['13PB-0', '13XJ-0'], path: simple, reviews: 0 },
	{ ids: ['142J-0', '144H-0'], path: variable },
	{ ids: ['1465-0', '1483-0'], path: variable, select: true },
	{ ids: ['1ZX0-0', '200D-0'], path: simple, reviews: 8, fragment: true },
	{ ids: ['203Q-0', '209H-0'], path: simple, reviews: 8, fragment: true, expand: true },
];
const selectedIds = new Set(process.argv.slice(2));
if (!selectedIds.size) throw new Error('Pass the Paper IDs corresponding to the loaded review fixture.');
const browser = await chromium.launch({ channel: 'chrome' });

try {
	for (const state of states) {
		for (const id of state.ids) {
			if (!selectedIds.has(id)) continue;
			const output = join('artifacts', 'redesign', 'parity', id);
			const paper = await readFile(join(output, 'paper.png'));
			const width = paper.readUInt32BE(16);
			const height = paper.readUInt32BE(20);
			const context = await browser.newContext({
				viewport: { width, height },
				deviceScaleFactor: 1,
				isMobile: width < 768,
				hasTouch: width < 768,
			});
			try {
				const page = await context.newPage();
				await page.goto(new URL(state.path, baseURL).href, { waitUntil: 'load' });
				const closeCookies = page.locator('#cn-close-notice');
				if (await closeCookies.isVisible()) {
					await closeCookies.click();
					await page.locator('#cookie-notice').waitFor({ state: 'hidden' });
				}
				await page.evaluate(() => document.fonts.ready);
				const reviewItems = page.locator('[data-reviews-list] .review-card');
				const reviewSection = page.locator('.product-reviews').filter({ has: page.locator('[data-reviews-list]') });
				const expectedVisible = state.reviews === 8 ? 5 : state.reviews;
				if (expectedVisible !== undefined && await reviewItems.count() !== expectedVisible) {
					throw new Error(`${id}: expected ${expectedVisible} visible review cards, found ${await reviewItems.count()}.`);
				}
				if (state.select) {
					const option = page.locator('.options__item').filter({ hasText: /Без привязки/i });
					await option.click();
					await page.locator('.options__item.option_active').waitFor();
					await page.locator('.product-purchase__actions .cart__btn:not([disabled])').waitFor();
					await page.mouse.move(0, 0);
				}
				if (state.expand) {
					await page.locator('.product-reviews__more').click();
					await reviewItems.nth(7).waitFor();
					await page.mouse.move(0, 0);
				}
				if (state.fragment) {
					const inset = width < 768 ? 24 : 50;
					await reviewSection.evaluate((node, inset) => {
						window.scrollTo({ top: window.scrollY + node.getBoundingClientRect().top - inset, behavior: 'instant' });
					}, inset);
				}
				await page.evaluate(() => Promise.all([...document.images].filter((image) => {
					const rect = image.getBoundingClientRect();
					return rect.height > 0 && rect.top < window.innerHeight && rect.bottom >= 0;
				}).map((image) => image.decode().catch(() => {}))));
				const geometry = await page.evaluate(() => {
					const selectors = [
						'.product-top', '.product-images', '.product-details',
						'.product-purchase__actions', '.product-purchase__download',
						'.product-extra__about', '.product-extra__info', '.product-extra__questions',
						'.product-reviews', '.product-reviews__heading', '.review-card',
						'.product-reviews__footer', '.product-reviews__more',
						'.product-upsells', '.product-upsells-grid', '.footer',
					];
					return Object.fromEntries(selectors.map((selector) => [selector, document.querySelector(selector)?.getBoundingClientRect().toJSON()]));
				});
				console.log(JSON.stringify({ id, url: state.path, geometry }));
				await page.screenshot({
					path: join(output, 'actual.png'),
					// The Paper fragment contains reviews only, without the page-level purchase bar.
					style: state.fragment ? '.product-sticky-buy { visibility: hidden !important; }' : undefined,
				});
			} finally {
				await context.close();
			}
		}
	}
} finally {
	await browser.close();
}
