import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await page.goto(process.env.ITSOFT_BASE_URL || 'http://localhost:8080/', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const selectors = [
	'body', '.header-main', '.home-hero', '.home-main', '.shop-cats',
	'.home-main > .popular-products', '.products-block', '.products-block__header',
	'.products-block__carousel', '.products-block__viewport', '.catalog-card',
	'.catalog-card__media', '.catalog-card__body', '.catalog-card__eyebrow',
	'.catalog-card__title', '.catalog-card__footer', '.catalog-card__pricing',
	'.catalog-card__actions', '.catalog-card__home-quick', '.catalog-card__home-details',
	'.products-block__pagination', '.useful-articles', '.home-store-note', '.footer',
	'.footer__main', '.footer__grid', '.footer__bar', '.footer__bar-inner',
	'.footer__docs', '.footer .docs__list', '.footer__copyright', '.footer__developer',
];

const result = await page.evaluate((requested) => Object.fromEntries(requested.map((selector) => {
	const node = document.querySelector(selector);
	if (!node) return [selector, null];
	const box = node.getBoundingClientRect();
	const style = getComputedStyle(node);
	return [selector, {
		x: box.x, y: box.y, width: box.width, height: box.height,
		scrollWidth: node.scrollWidth, scrollHeight: node.scrollHeight,
		marginTop: style.marginTop, marginBottom: style.marginBottom,
		paddingTop: style.paddingTop, paddingBottom: style.paddingBottom,
		gap: style.gap, overflow: style.overflow,
		minWidth: style.minWidth, maxWidth: style.maxWidth,
		flex: style.flex, flexShrink: style.flexShrink,
	}];
})), selectors);

console.log(JSON.stringify(result, null, 2));
await browser.close();
