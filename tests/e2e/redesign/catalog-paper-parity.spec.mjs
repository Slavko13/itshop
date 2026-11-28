import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import nodePath from 'node:path';

async function openStableCatalog(page, width, height) {
	await page.setViewportSize({ width, height });
	const response = await page.goto('/shop/', { waitUntil: 'domcontentloaded' });
	expect(response?.status()).toBeLessThan(400);

	const accept = page.locator('#cn-accept-cookie');
	if (await accept.isVisible().catch(() => false)) {
		await accept.click();
		await expect(page.locator('#cookie-notice')).toBeHidden();
	}

	await page.evaluate(async () => {
		await document.fonts.ready;
		for (let y = 0; y < document.documentElement.scrollHeight; y += Math.max(420, window.innerHeight * .75)) {
			window.scrollTo(0, y);
			await new Promise((resolve) => setTimeout(resolve, 30));
		}
		window.scrollTo(0, 0);
	});
	await page.waitForTimeout(250);
}

async function capture(page, paperId, options = {}) {
	if (process.env.ITSOFT_WRITE_PAPER_CAPTURE !== '1') return;
	const directory = nodePath.resolve('artifacts/redesign/parity', paperId);
	await mkdir(directory, { recursive: true });
	const layout = await page.evaluate(() => {
		const selectors = [
			'.catalog', '.catalog__shell', '.catalog__breadcrumbs', '.catalog__title',
			'.catalog__layout', '.catalog-filters__search', '.catalog-filters__ordering',
			'.catalog-grid__list', '.catalog-card', '.catalog-card__media',
			'.catalog-card__body', '.catalog-card__title', '.catalog-card__pricing',
			'.catalog-card__actions', '.catalog-card__buy', '.catalog-card__quick-buy',
			'.catalog-grid__pagination', '.site-footer',
		];
		return Object.fromEntries(selectors.map((selector) => {
			const node = document.querySelector(selector);
			if (!node) return [selector, null];
			const rect = node.getBoundingClientRect();
			const styles = getComputedStyle(node);
			return [selector, {
				x: rect.x, y: rect.y + window.scrollY, width: rect.width, height: rect.height,
				display: styles.display, flexDirection: styles.flexDirection,
				overflow: styles.overflow,
			}];
		}));
	});
	await writeFile(nodePath.join(directory, 'actual-layout.json'), `${JSON.stringify(layout, null, 2)}\n`);
	await page.screenshot({
		path: nodePath.join(directory, 'actual.png'),
		fullPage: options.fullPage ?? true,
		animations: 'disabled',
	});
}

test('Paper 11IK-0 desktop catalogue', async ({ page }) => {
	await openStableCatalog(page, 1440, 1000);
	await capture(page, '11IK-0');
});

test('Paper 11S5-0 mobile catalogue', async ({ page }) => {
	await openStableCatalog(page, 390, 844);
	const sidebar = page.locator('.catalog-sidebar__header');
	const form = page.locator('.catalog-filters__search');
	const grid = page.locator('.catalog-grid__list');
	const pagination = page.locator('.catalog-grid__pagination');
	const footer = page.locator('.footer');
	expect(await sidebar.boundingBox()).toEqual({ x: 20, y: 228, width: 350, height: 44 });
	expect(await form.boundingBox()).toEqual({ x: 20, y: 290, width: 350, height: 46 });
	const gridBounds = await grid.boundingBox();
	const paginationBounds = await pagination.boundingBox();
	const footerBounds = await footer.boundingBox();
	expect(gridBounds.y).toBe(429);
	expect(paginationBounds.y - (gridBounds.y + gridBounds.height)).toBe(18);
	expect(footerBounds.y - (paginationBounds.y + paginationBounds.height)).toBe(36);
	await capture(page, '11S5-0');
});

test('Paper 11VS-0 desktop sorting', async ({ page }) => {
	await openStableCatalog(page, 1440, 1000);
	await page.locator('.catalog-sort__button').click();
	await expect(page.locator('.catalog-sort__menu')).toBeVisible();
	await capture(page, '11VS-0');
});

test('Paper 125D-0 mobile sorting sheet', async ({ page }) => {
	await openStableCatalog(page, 390, 844);
	const toggle = page.locator('.catalog-sort__button');
	await toggle.click();
	const sheet = page.locator('.catalog-sort__menu');
	await expect(sheet).toBeVisible();
	expect(await sheet.boundingBox()).toEqual({ x: 0, y: 474, width: 390, height: 370 });
	const backdrop = await page.evaluate(() => {
		const ordering = document.querySelector('.catalog-ordering--enhanced.is-open');
		const header = document.querySelector('.header');
		const headerBox = header.getBoundingClientRect();
		return {
			color: getComputedStyle(ordering, '::before').backgroundColor,
			overHeader: document.elementFromPoint(headerBox.x + 24, headerBox.top + 24) === ordering,
		};
	});
	expect(backdrop).toEqual({ color: 'rgba(25, 18, 42, 0.4)', overHeader: true });
	await capture(page, '125D-0', { fullPage: false });
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();
	await expect(toggle).toBeFocused();
});
