import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import nodePath from 'node:path';

const cases = [
	{ id: '19IN-0', route: '/articles/', width: 1440, height: 1000, root: '.articles-paper' },
	{ id: '19PO-0', route: '/articles/', width: 390, height: 844, root: '.articles-paper' },
	{ id: '1AB4-0', route: '/faq/', width: 1440, height: 1000, root: '.faq-page' },
	{ id: '1AFK-0', route: '/faq/', width: 390, height: 844, root: '.faq-page' },
	{ id: '1DVS-0', route: '/privacy/', width: 1440, height: 1000, root: '.legal-paper' },
	{ id: '1DZM-0', route: '/privacy/', width: 390, height: 844, root: '.legal-paper' },
];

async function openStablePage(page, item) {
	await page.setViewportSize({ width: item.width, height: item.height });
	const response = await page.goto(item.route, { waitUntil: 'domcontentloaded' });
	expect(response?.status()).toBeLessThan(400);

	const accept = page.locator('#cn-accept-cookie');
	if (await accept.isVisible().catch(() => false)) {
		await accept.click();
		await expect(page.locator('#cookie-notice')).toBeHidden();
	}

	await expect(page.locator(item.root)).toBeVisible();
	await page.evaluate(async () => {
		await document.fonts.ready;
		await Promise.all([...document.images].map(async (image) => {
			// Keep the initial article list at page one while decoding offscreen covers.
			image.loading = 'eager';
			await image.decode().catch(() => {});
		}));
	});
	await page.mouse.move(0, 0);
	await page.waitForTimeout(200);
}

async function capture(page, item) {
	if (process.env.ITSOFT_WRITE_PAPER_CAPTURE !== '1') return;
	const directory = nodePath.resolve('artifacts/redesign/parity', item.id);
	await mkdir(directory, { recursive: true });
	const layout = await page.evaluate((rootSelector) => {
		const selectors = [
			rootSelector,
			`${rootSelector} .grid-container`,
			`${rootSelector} .breadcrumbs`,
			`${rootSelector} h1`,
			'.articles-paper__grid',
			'.articles-paper__card',
			'.faq-page__accordion',
			'.product-extra__faq-item',
			'.faq-page__help',
			'.legal-paper__layout',
			'.legal-paper__toc',
			'.legal-paper__content',
			'.footer',
		];
		const entries = selectors.map((selector) => {
			const node = document.querySelector(selector);
			if (!node) return [selector, null];
			const rect = node.getBoundingClientRect();
			const styles = getComputedStyle(node);
			return [selector, {
				x: rect.x,
				y: rect.y + window.scrollY,
				width: rect.width,
				height: rect.height,
				fontSize: styles.fontSize,
				lineHeight: styles.lineHeight,
				gap: styles.gap,
				padding: styles.padding,
				borderRadius: styles.borderRadius,
			}];
		});
		return {
			document: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
			selectors: Object.fromEntries(entries),
		};
	}, item.root);
	await writeFile(nodePath.join(directory, 'actual-layout.json'), `${JSON.stringify(layout, null, 2)}\n`);
	await page.screenshot({ path: nodePath.join(directory, 'actual.png'), fullPage: true, animations: 'disabled' });
}

for (const item of cases) {
	test(`Paper ${item.id} ${item.route} at ${item.width}px`, async ({ page }) => {
		await openStablePage(page, item);
		if (item.route === '/articles/') {
			await expect(page.locator('.articles-paper--index .articles-paper__card')).toHaveCount(9);
			await expect(page.locator('.articles-paper--index .articles-paper__cover img')).toHaveCount(9);
		}
		await capture(page, item);
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
		expect(overflow).toBeLessThanOrEqual(1);
	});
}

test('FAQ accordion keeps one accessible state transition', async ({ page }) => {
	const item = cases.find(({ id }) => id === '1AFK-0');
	await openStablePage(page, item);
	const items = page.locator('[data-faq-item]');
	expect(await items.count()).toBeGreaterThan(1);
	const firstQuestion = items.first().locator('[data-faq-trigger]');
	expect(await firstQuestion.boundingBox()).toEqual({ x: 36, y: 190, width: 318, height: 44 });
	const second = items.nth(1);
	const trigger = second.locator('[data-faq-trigger]');
	expect(await trigger.boundingBox()).toEqual({ x: 36, y: 320, width: 318, height: 44 });
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await trigger.click();
	await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	await expect(second.locator('[data-faq-content]')).toHaveAttribute('aria-hidden', 'false');
	await trigger.focus();
	await expect(trigger).toBeFocused();
	await expect(page.locator('.faq-page__help-mail')).toHaveAttribute('href', 'mailto:support@itsoft.ru');
});

test('archive continues to load each article beyond the nine-card first page', async ({ page }) => {
	const item = cases.find(({ id }) => id === '19IN-0');
	await openStablePage(page, item);
	const archive = page.locator('.articles-paper--index [data-blog-grid]');
	const cards = archive.locator('.articles-paper__card');
	await expect(cards).toHaveCount(9);
	const maxPages = Number(await archive.getAttribute('data-max-pages'));
	test.skip(maxPages < 2, 'The local article catalog has no further pages');
	await archive.locator('.blog-grid__sentinel').scrollIntoViewIfNeeded();
	await expect(archive).toHaveAttribute('data-current-page', '2');
	const links = await cards.locator('.articles-paper__cover').evaluateAll((covers) => covers.map((cover) => cover.href));
	expect(links.length).toBeGreaterThan(9);
	expect(new Set(links).size).toBe(links.length);
});

test('legal table of contents anchors target visible document sections', async ({ page }) => {
	const item = cases.find(({ id }) => id === '1DVS-0');
	await openStablePage(page, item);
	const links = page.locator('.legal-paper__toc a');
	expect(await links.count()).toBeGreaterThan(0);
	const href = await links.first().getAttribute('href');
	expect(href).toMatch(/^#legal-section-/);
	await links.first().click();
	await expect(page.locator(href)).toBeVisible();
});
