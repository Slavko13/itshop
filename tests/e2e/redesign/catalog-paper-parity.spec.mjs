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

async function expectUncroppedCovers(page) {
	const cards = page.locator('.catalog-grid__list .catalog-card');
	await expect(cards.first()).toBeVisible();
	await expect(cards.locator('.catalog-card__labels')).toHaveCount(0);
	const covers = await cards.locator('.catalog-card__image').evaluateAll(images => images.map(image => {
		const cover = image.getBoundingClientRect();
		const frame = image.parentElement.getBoundingClientRect();
		return {
			fit: getComputedStyle(image).objectFit,
			overflows: cover.top < frame.top - 1 || cover.bottom > frame.bottom + 1 ||
				cover.left < frame.left - 1 || cover.right > frame.right + 1,
		};
	}));
	expect(covers.length).toBe(await cards.count());
	for (const cover of covers) expect(cover).toEqual({ fit: 'contain', overflows: false });
}

test('Paper 11IK-0 desktop catalogue', async ({ page }) => {
	await openStableCatalog(page, 1440, 1000);
	await expectUncroppedCovers(page);
	await capture(page, '11IK-0');
});

test('Paper 11S5-0 mobile catalogue', async ({ page }) => {
	await openStableCatalog(page, 390, 844);
	await expectUncroppedCovers(page);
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

test('full product names and actions fit catalog, search and recommendation cards', async ({ page }) => {
	const routes = [
		['/shop/', '.catalog-grid'],
		['/product-category/windows-server-rds/', '.catalog-grid'],
		['/?s=Windows&post_type=product', '.catalog-grid'],
		['/?s=Windows', '.itsoft-search'],
		['/product/windows-11-iot-enterprise-2024-ltsc-korporativnaya/', '.product-upsells'],
	];
	const viewport = page.viewportSize();
	const widths = viewport.width === 390 ? [390, 320] : [viewport.width];
	for (const width of widths) {
		await page.setViewportSize({ ...viewport, width });
		for (const [path, scope] of routes) {
			const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
			expect(response?.status()).toBe(200);
			await page.evaluate(() => document.fonts.ready);
			const cards = page.locator(`${scope} .catalog-card:visible`);
			expect(await cards.count()).toBeGreaterThan(0);
			if (width === 768 && scope === '.catalog-grid') {
				const sidebar = page.locator('.catalog-sidebar__body');
				await expect(sidebar).toBeVisible();
				await expect(sidebar).toHaveCSS('opacity', '1');
				const grid = page.locator('.catalog-grid__list');
				const search = page.locator('.catalog-filters__search');
				expect(await grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(2);
				expect((await search.boundingBox()).width).toBeCloseTo((await grid.boundingBox()).width, 0);
			}
			const clipped = await cards.evaluateAll(elements => elements.flatMap(card => {
				const title = card.querySelector('.catalog-card__title');
				const link = title.querySelector('.catalog-card__link');
				const actions = card.querySelector('.catalog-card__actions');
				const inside = (inner, outer) => inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
				const textFits = (element, ...boxes) => {
					const range = document.createRange();
					range.selectNodeContents(element);
					const lines = [...range.getClientRects()].filter(rect => rect.width);
					return lines.length && lines.every(line => boxes.every(box => inside(line, box)));
				};
				const cardBox = card.getBoundingClientRect();
				const errors = [];
				if (!textFits(link, link.getBoundingClientRect(), title.getBoundingClientRect(), cardBox)) {
					errors.push(link.textContent.trim());
				}
				if (actions?.getClientRects().length && !inside(actions.getBoundingClientRect(), cardBox)) {
					errors.push(`${link.textContent.trim()} (actions)`);
				}
				for (const button of card.querySelectorAll('.catalog-card__buy, .catalog-card__quick-buy')) {
					if (!button.getClientRects().length) continue;
					const label = button.querySelector('.catalog-card__buy-label') || button;
					const buttonBox = button.getBoundingClientRect();
					const labelClips = getComputedStyle(label).overflowX !== 'visible';
					const { left, right } = labelClips ? label.getBoundingClientRect() : buttonBox;
					const labelArea = { left, right, top: buttonBox.top, bottom: buttonBox.bottom };
					if (!textFits(label, labelArea, buttonBox, cardBox)) {
						errors.push(`${link.textContent.trim()} (${label.textContent.trim()})`);
					}
				}
				return errors;
			}));
			expect(clipped, `${path} at ${width}px`).toEqual([]);
		}
	}
});
