import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const baseURL = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const states = [
	{ id: '10FK-0', optIn: true },
	{ id: '116R-0', optIn: true },
	{ id: '1SUW-1', optIn: true },
	{ id: '1EBP-0', optIn: true, element: '.home-hero' },
	{ id: '1CH6-0', state: 'catalog' },
	{ id: '1CK2-0', state: 'catalog' },
	{ id: '1CM0-0', state: 'catalog', branch: 'Microsoft Office' },
	{ id: '1COW-0', state: 'catalog', branch: 'Microsoft Office' },
	{ id: '1CQW-0', state: 'catalog', branch: 'Microsoft Windows' },
	{ id: '1CTS-0', state: 'catalog', branch: 'Microsoft Windows' },
	{ id: '1CV8-0', state: 'help' },
	{ id: '1CY4-0', state: 'help' },
	{ id: '1CZP-0', state: 'suggestions' },
	{ id: '1D2L-0', state: 'suggestions' },
	{ id: '1D40-0', url: '/?s=Windows' },
	{ id: '1D96-0', url: '/?s=Windows' },
	{ id: '1DC4-0', url: '/?s=Windows+99' },
	{ id: '1DFP-0', url: '/?s=Windows+99' },
	{ id: '1DIA-0', url: '/this-page-does-not-exist-paper-qa/' },
	{ id: '1DLO-0', url: '/this-page-does-not-exist-paper-qa/' },
];

const browser = await chromium.launch({ channel: 'chrome' });

try {
	for (const state of states) {
		if (state.optIn && process.argv.length <= 2) continue;
		if (process.argv.length > 2 && !process.argv.slice(2).includes(state.id)) continue;
		const outputDir = path.resolve('artifacts', 'redesign', 'parity', state.id);
		const paper = await readFile(path.join(outputDir, 'paper.png'));
		const width = paper.readUInt32BE(16);
		const height = paper.readUInt32BE(20);
		const mobile = width <= 1024;
		const context = await browser.newContext({
			viewport: { width, height },
			deviceScaleFactor: 1,
			isMobile: mobile,
			hasTouch: mobile,
		});
		const page = await context.newPage();
		const response = await page.goto(new URL(state.url || '/', baseURL).href, { waitUntil: 'domcontentloaded' });
		if (state.state === 'catalog' || (state.state === 'help' && mobile)) {
			await page.locator(mobile ? '.mobile-nav__burger' : '.catalog-btn').click();
			await page.locator('.catalog__nav.active').waitFor({ state: 'visible' });
			if (state.branch) {
				await page.getByRole('button', { name: `Показать подкатегории: ${state.branch}` }).click();
				await page.locator('.catalog-nav__parent-item.open .catalog-nav__children-panel').waitFor();
			}
		}
		if (state.state === 'help') {
			await page.locator(mobile ? '.catalog-nav__help-toggle' : '.header-help__toggle').click();
			await page.locator('.header-help__menu:visible').waitFor();
		}
		if (state.state === 'suggestions') {
			await page.locator('.header-main__search .search__mobile-button').click();
			await page.locator('#itsoft-header-search').fill('Windows');
			await page.locator('.header-main__search .search-suggestions--open').waitFor();
		}
		if (!mobile) await page.mouse.move(0, 0);
		await page.evaluate(async () => {
			const images = [...document.images].filter((image) => {
				const rect = image.getBoundingClientRect();
				return rect.height > 0 && rect.top < window.innerHeight;
			});
			for (const image of images) image.loading = 'eager';
			await Promise.race([
				Promise.all([document.fonts.ready, ...images.map((image) => image.decode().catch(() => {}))]),
				new Promise((resolve) => setTimeout(resolve, 8_000)),
			]);
		});
		const geometry = await page.evaluate(() => ({
			header: document.querySelector('.header-main')?.getBoundingClientRect().toJSON(),
			nav: document.querySelector('.catalog__nav')?.getBoundingClientRect().toJSON(),
			layout: document.querySelector('.catalog-nav__layout')?.getBoundingClientRect().toJSON(),
			labels: [...document.querySelectorAll('.catalog-nav__parent-text')].map((node) => node.textContent.trim()),
		}));
		console.log(JSON.stringify({ id: state.id, url: state.url || '/', status: response?.status(), geometry }));
		await mkdir(outputDir, { recursive: true });
		const screenshot = { path: path.join(outputDir, 'actual.png') };
		if (state.element) await page.locator(state.element).screenshot(screenshot);
		else await page.screenshot(screenshot);
		await context.close();
	}
} finally {
	await browser.close();
}
