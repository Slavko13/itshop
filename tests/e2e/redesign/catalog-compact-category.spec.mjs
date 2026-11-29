import { expect, test } from '@playwright/test';

const office = '/product-category/microsoft-office/';
const states = [
	{ path: `${office}office-dlya-macos/`, title: 'Office для macOS', cards: 5 },
	{ path: `${office}microsoft-365/`, title: 'Microsoft 365', emptyLink: /microsoft-office\/$/ },
	{ path: '/product-category/microsoft-windows/', title: 'Microsoft Windows' },
	{ path: '/product-category/microsoft-sql-server/', title: 'Microsoft SQL Server', emptyLink: /shop\/$/ },
];

for (const state of states) {
	test(`Paper category ${state.title} shows the expected archive state`, async ({ page }) => {
		const response = await page.goto(state.path, { waitUntil: 'domcontentloaded' });
		expect(response?.status()).toBe(200);
		const archive = page.locator('.catalog--compact-category');
		const heading = archive.getByRole('heading', { level: 1, name: state.title });
		await expect(heading).toBeVisible();
		await expect(archive.getByRole('navigation', { name: 'Хлебные крошки' }).getByRole('link', { name: 'Каталог' })).toHaveAttribute('href', /\/shop\/$/);
		const cards = archive.locator('.catalog-card');
		const isMobilePaper = page.viewportSize().width === 390;

		if (isMobilePaper) {
			expect(await archive.locator('.catalog__breadcrumbs').boundingBox()).toEqual({ x: 20, y: 88, width: 350, height: 18 });
			await expect(heading).toHaveCSS('line-height', '34px');
			const search = archive.locator('.catalog-filters__search');
			expect(await search.boundingBox()).toEqual({ x: 20, y: 272, width: 350, height: 46 });
			expect(await search.getByRole('button', { name: 'Найти' }).boundingBox()).toEqual({ x: 276, y: 272, width: 94, height: 44 });
		}
		if (page.viewportSize().width === 1440 && state.title === 'Microsoft Windows') {
			expect(await archive.locator('.catalog__breadcrumbs').boundingBox()).toEqual({ x: 80, y: 103, width: 1280, height: 18 });
			await expect(heading).toHaveCSS('font-size', '36px');
			expect(await archive.locator('.catalog-grid__list').boundingBox()).toMatchObject({ x: 368, y: 321, width: 992 });
		}

		if (state.emptyLink) {
			const empty = archive.locator('.catalog-empty');
			await expect(empty.getByRole('heading', { name: 'В этой категории пока нет товаров' })).toBeVisible();
			await expect(empty.getByRole('link')).toHaveAttribute('href', state.emptyLink);
			await expect(empty).toHaveCSS('text-align', 'left');
			await expect(cards).toHaveCount(0);
			if (isMobilePaper) expect(await empty.boundingBox()).toEqual({ x: 20, y: 336, width: 350, height: 268 });
		} else {
			if (state.cards) await expect(cards).toHaveCount(state.cards);
			expect(await cards.count()).toBeGreaterThan(1);
			await expect(archive.locator('.catalog-filters__results')).toBeVisible();
			await expect(archive.locator('.catalog-sort__button')).toBeVisible();
			for (const card of await cards.all()) {
				await expect(card.locator('.catalog-card__image')).toHaveCSS('object-fit', 'contain');
				await expect(card.locator('.catalog-card__image')).toHaveCSS('height', page.viewportSize().width < 768 ? '104px' : '166px');
				await expect(card.locator('.catalog-card__buy')).toBeVisible();
				await expect(card.locator('.catalog-card__quick-buy')).toBeVisible();
				if (isMobilePaper) {
					await expect(card.locator('.catalog-card__quick-buy')).toHaveCSS('border-radius', '8px');
					const label = card.locator('.catalog-card__buy-label');
					await expect(label).toBeVisible();
					expect(await label.evaluate((node) => node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1)).toBe(true);
				}
			}
		}

		const categories = archive.locator('.catalog-sidebar__toggle');
		if (await categories.isVisible()) {
			await expect(archive.locator('.catalog-sidebar__current')).toHaveText(state.title);
			await categories.click();
			await expect(categories).toHaveAttribute('aria-expanded', 'true');
		}
		await expect(archive.locator('.catalog-tree__link[aria-current="page"]')).toHaveText(state.title);
		await expect(archive.locator('.catalog-filters__search')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
	});
}
