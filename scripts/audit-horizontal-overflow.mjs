import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome' });
const width = Number(process.env.ITSOFT_AUDIT_WIDTH || 390);
const page = await browser.newPage({ viewport: { width, height: width <= 390 ? 844 : 1024 }, isMobile: width <= 390, hasTouch: width <= 390 });
for (const warmupUrl of (process.env.ITSOFT_AUDIT_WARMUP || '').split(',').filter(Boolean)) {
	await page.goto(warmupUrl, { waitUntil: 'networkidle' });
}
await page.goto(process.env.ITSOFT_AUDIT_URL || 'http://localhost:8080/', { waitUntil: 'networkidle' });
const result = await page.evaluate(() => ({
	innerWidth: window.innerWidth,
	outerWidth: window.outerWidth,
	clientWidth: document.documentElement.clientWidth,
	scrollWidth: document.documentElement.scrollWidth,
	bodyScrollWidth: document.body?.scrollWidth,
	productGeometry: ['.product-page', '.product-extra', '.product-extra__info', '.product-extra__tags', '.product-extra__tags-list', '.product-upsells'].map((selector) => {
		const element = document.querySelector(selector);
		if (!element) return { selector, missing: true };
		const rect = element.getBoundingClientRect();
		const style = getComputedStyle(element);
		return { selector, left: rect.left, right: rect.right, width: rect.width, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, display: style.display, overflowX: style.overflowX, gridColumns: style.gridTemplateColumns };
	}),
	viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content'),
	screenReaderText: (() => {
		const element = document.querySelector('.item-posts__link > .screen-reader-text');
		if (!element) return null;
		const style = getComputedStyle(element);
		const rect = element.getBoundingClientRect();
		return { left: rect.left, right: rect.right, width: rect.width, position: style.position, clip: style.clip, clipPath: style.clipPath };
	})(),
	boundary: [...document.querySelectorAll('body *')]
		.map((element) => {
			const rect = element.getBoundingClientRect();
			const style = getComputedStyle(element);
			return { tag: element.tagName.toLowerCase(), className: typeof element.className === 'string' ? element.className : '', left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), overflowX: style.overflowX };
		})
		.filter((item) => item.right >= document.documentElement.scrollWidth - 2 && item.right <= document.documentElement.scrollWidth + 2)
		.slice(0, 40),
	offenders: [...document.querySelectorAll('body *')]
		.map((element) => {
			const rect = element.getBoundingClientRect();
			return {
				tag: element.tagName.toLowerCase(),
				className: typeof element.className === 'string' ? element.className : '',
				left: Math.round(rect.left),
				right: Math.round(rect.right),
				width: Math.round(rect.width),
			};
		})
		.filter((item) => item.width > 1 && (item.left < -1 || item.right > window.innerWidth + 1))
		.slice(0, 40),
}));
console.log(JSON.stringify(result, null, 2));
await browser.close();
