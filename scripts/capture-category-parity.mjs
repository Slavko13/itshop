import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
if (!['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
	throw new Error('Category comparison uses the local WordPress instance.');
}

const states = [
	{ ids: ['129L-0', '12HE-0'], url: '/product-category/microsoft-office/office-dlya-macos/' },
	{ ids: ['12LQ-0', '12Q6-0'], url: '/product-category/microsoft-office/microsoft-365/' },
	{ ids: ['12UM-0'], url: '/product-category/microsoft-windows/' },
	{ ids: ['132C-0', '135Q-0'], url: '/product-category/microsoft-sql-server/' },
];
const selected = new Set(process.argv.slice(2).filter((arg) => !arg.startsWith('--')));
const before = process.argv.includes('--before');
const browser = await chromium.launch({ channel: 'chrome' });
try {
	for (const { ids, url } of states) {
		for (const id of ids) {
			if (selected.size && !selected.has(id)) continue;
			const directory = path.resolve('artifacts', 'redesign', 'parity', id);
			await mkdir(directory, { recursive: true });
			const paper = await readFile(path.join(directory, 'paper.png'));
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
				const response = await page.goto(new URL(url, origin).href, { waitUntil: 'load' });
				if (response?.status() !== 200) throw new Error(`Unexpected status for ${url}: ${response?.status()}`);
				const cookieClose = page.locator('#cn-close-notice');
				if (await cookieClose.isVisible()) {
					await cookieClose.click();
					await page.locator('#cookie-notice').waitFor({ state: 'hidden' });
				}
				await page.evaluate(async () => {
					await document.fonts.ready;
					for (const image of document.images) image.loading = 'eager';
					await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => {})));
				});
				const layout = await page.evaluate(() => {
					const selectors = [
						'.header-main', '.catalog__shell', '.catalog__breadcrumbs', '.catalog__title', '.catalog__layout', '.catalog__sidebar',
						'.catalog-sidebar__toggle', '.catalog__active-category', '.catalog-filters__search', '.catalog-filters__ordering',
						'.catalog-empty', '.catalog-grid__summary', '.catalog-grid__list', '.catalog-card', '.catalog-card__image',
						'.catalog-card__pricing', '.catalog-card__actions', '.footer',
					];
					return {
						viewport: { width: innerWidth, height: innerHeight },
						documentHeight: document.documentElement.scrollHeight,
						horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
						cardCount: document.querySelectorAll('.catalog-grid__list .catalog-card').length,
						elements: Object.fromEntries(selectors.map((selector) => {
							const node = document.querySelector(selector);
							if (!node) return [selector, null];
							const { x, y, width, height } = node.getBoundingClientRect();
							return [selector, { x, y, width, height, display: getComputedStyle(node).display }];
						})),
					};
				});
				const imageName = before ? 'before.png' : 'actual.png';
				const layoutName = before ? 'before-layout.json' : 'actual-layout.json';
				await page.screenshot({ path: path.join(directory, imageName), animations: 'disabled' });
				await writeFile(path.join(directory, layoutName), `${JSON.stringify(layout, null, 2)}\n`);
				if (!before && layout.documentHeight > height) {
					await page.screenshot({ path: path.join(directory, 'actual-full.png'), animations: 'disabled', fullPage: true });
				}
				console.log(`${id} ${width}×${height}: ${layout.cardCount} cards, document ${layout.documentHeight}px`);
			} finally {
				await context.close();
			}
		}
	}
} finally {
	await browser.close();
}
