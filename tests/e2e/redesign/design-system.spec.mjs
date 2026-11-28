import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { horizontalOverflow, waitForStablePage } from './helpers.mjs';

async function visit(page, path) {
	await page.goto(path, { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	expect(await horizontalOverflow(page), `${path} must not overflow horizontally`).toBeLessThanOrEqual(1);
}

test('home follows the approved Paper section order', async ({ page }) => {
	await visit(page, '/');
	const sections = page.locator('.home-main h2');
	const headings = await sections.allTextContents();
	expect(headings.join(' | ')).toContain('Каталог лицензий');
	expect(headings.join(' | ')).toContain('Популярные товары');
	expect(headings.join(' | ')).toContain('Полезные статьи');
	expect(await page.getByText('Рекомендуем приобрести', { exact: true }).count()).toBe(0);
	const positions = await Promise.all(['Каталог лицензий', 'Популярные товары', 'Полезные статьи'].map(async (text) => {
		return page.getByRole('heading', { name: text, exact: true }).evaluate((node) => node.getBoundingClientRect().top + scrollY);
	}));
	expect(positions[0]).toBeLessThan(positions[1]);
	expect(positions[1]).toBeLessThan(positions[2]);
});

test('home hero keeps the Paper action dimensions at native widths', async ({ page }) => {
	await visit(page, '/');
	const action = page.getByRole('link', { name: 'Выбрать лицензию' });
	await expect(action).toBeVisible();
	const box = await action.boundingBox();
	const { width } = page.viewportSize();
	expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0);
	if (width === 390) expect([box.width, box.height]).toEqual([190, 46]);
	if (width === 1440) expect([box.width, box.height]).toEqual([248, 54]);
});

test('home product cards show two complete title lines and align prices and actions', async ({ page }) => {
	await visit(page, '/');
	const cards = page.locator('.home-main > .popular-products:not(.recommend-products) .catalog-card');
	expect(await cards.count()).toBeGreaterThan(2);
	const mobile = page.viewportSize().width < 576;
	const titles = ['Windows 11 Home', 'Microsoft Windows Server 2025 Standard', 'Windows 11 Enterprise 2024 LTSC (Корпоративная)'];
	const layout = await cards.evaluateAll((products, samples) => products.slice(0, samples.length).map((product, index) => {
		const title = product.querySelector('.catalog-card__title');
		const link = title.querySelector('a');
		link.textContent = samples[index];
		const cardTop = product.getBoundingClientRect().top;
		const measure = (selector) => {
			const { top, height } = product.querySelector(selector).getBoundingClientRect();
			return [Math.round(top - cardTop), Math.round(height)];
		};
		return {
			title: measure('.catalog-card__title'),
			link: measure('.catalog-card__title a'),
			price: measure('.catalog-card__pricing'),
			quick: measure('.catalog-card__home-quick'),
			details: measure('.catalog-card__home-details'),
		};
	}), titles);
	for (const [index, card] of layout.entries()) {
		expect(card.title).toEqual(mobile ? [219, 54] : [328, 56]);
		expect(card.link[1]).toBe((mobile ? 24 : 28) * (index === 0 ? 1 : 2));
		expect(card.link[0] + card.link[1]).toBeLessThanOrEqual(card.title[0] + card.title[1]);
		expect(card.price[0]).toBe(mobile ? 277 : 400);
		expect(card.quick).toEqual(mobile ? [321, 44] : [456, 48]);
		expect(card.details).toEqual(mobile ? [375, 44] : [514, 46]);
	}
});

test('every home category uses the Paper highlight only on interaction', async ({ page }) => {
	await visit(page, '/');
	const cards = page.locator('.shop-cats__item');
	expect(await cards.count()).toBeGreaterThan(1);
	const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches);
	const highlight = /rgb\(208, 204, 255\).*rgb\(204, 200, 254\)/;
	for (const card of await cards.all()) {
		await expect(card).toHaveCSS('border-right-width', '0px');
		await expect(card).toHaveCSS('border-bottom-width', '0px');
		await expect(card).toHaveCSS('box-shadow', 'none');
		const cover = card.locator('.shop-cats__img img');
		if (await cover.count()) {
			await expect(cover).toHaveCSS('object-fit', 'contain');
			expect(await cover.boundingBox()).toEqual(await card.locator('.shop-cats__img').boundingBox());
		}
	}
	if (canHover) {
		const geometry = (card) => card.evaluate((element) => {
			const { x, y, width, height } = element.getBoundingClientRect();
			return { x: x + scrollX, y: y + scrollY, width, height };
		});
		for (const card of await cards.all()) {
			await card.scrollIntoViewIfNeeded();
			const before = await geometry(card);
			const image = card.locator('.shop-cats__img');
			const imageWidth = (await image.boundingBox()).width;
			await card.hover();
			await expect(card).toHaveCSS('box-shadow', highlight);
			expect(await geometry(card)).toEqual(before);
			expect((await image.boundingBox()).width).toBeCloseTo(imageWidth - 8, 3);
		}
		await page.mouse.move(0, 0);
	}
	await page.keyboard.press('Tab');
	await cards.last().focus();
	await expect(cards.last()).toHaveCSS('box-shadow', highlight);
	await expect(cards.first()).toHaveCSS('box-shadow', 'none');
});

test('mobile home category cards and catalog link fit the screen', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile-chromium', 'phone viewport');
	for (const width of [320, 390, 430]) {
		await page.setViewportSize({ width, height: 844 });
		await visit(page, '/');
		const clipped = await page.locator('.shop-cats__item, .shop-cats__catalog-link').evaluateAll((items) => items.filter((item) => {
			const rect = item.getBoundingClientRect();
			return rect.left < 0 || rect.right > innerWidth || rect.bottom > item.closest('.shop-cats').getBoundingClientRect().bottom;
		}).map((item) => item.textContent.trim()));
		expect(clipped, `category links at ${width}px`).toEqual([]);
		const carousels = page.locator('.home-main > .popular-products:not(.recommend-products) .products-block__viewport, .useful-articles__list');
		await expect(carousels).toHaveCount(2);
		for (const carousel of await carousels.all()) {
			await expect(carousel).toHaveCSS('overflow-x', 'auto');
			expect(await carousel.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
		}
	}
});

test('mobile footer links remain inside the viewport at narrow and wide phone widths', async ({ page }) => {
	test.skip(page.viewportSize().width !== 390, 'Mobile Paper component adaptation');
	for (const width of [320, 375, 390, 430]) {
		await page.setViewportSize({ width, height: 844 });
		for (const route of ['/', '/faq/']) {
			await page.goto(route, { waitUntil: 'domcontentloaded' });
			const geometry = await page.locator('#site-footer').evaluate((footer) => {
				const rect = footer.getBoundingClientRect();
				const clipped = [...footer.querySelectorAll('a')].filter((link) => {
					const box = link.getBoundingClientRect();
					return box.width > 0 && (box.left < rect.left || box.right > rect.right || box.bottom > rect.bottom);
				}).map((link) => link.textContent.trim());
				return { width: rect.width, clipped };
			});
			expect(geometry, `${route} at ${width}px`).toEqual({ width, clipped: [] });
		}
	}
});

test('catalog sorting exposes exactly the five Paper options', async ({ page }) => {
	await visit(page, '/shop/');
	await page.locator('.catalog-sort__button').click();
	const options = page.locator('.catalog-sort__option');
	await expect(options).toHaveCount(5);
	await expect(options).toHaveText(['Рекомендуемые', 'По популярности', 'Сначала новые', 'Сначала дешевле', 'Сначала дороже']);
	if (page.viewportSize().width === 390) {
		const title = page.locator('.catalog__title');
		const box = await title.boundingBox();
		const lineHeight = parseFloat(await title.evaluate((node) => getComputedStyle(node).lineHeight));
		expect(box.height).toBeLessThanOrEqual(lineHeight + 1);
		const rows = await options.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().height)));
		expect(rows.every((height) => height === 48)).toBeTruthy();
	}
});

test('search breadcrumbs contain only valid list items', async ({ page }) => {
	await visit(page, '/?s=windows');
	const invalidChildren = await page.locator('.breadcrumbs__list').evaluate((list) => [...list.children].filter((node) => node.tagName !== 'LI').length);
	expect(invalidChildren).toBe(0);
	await expect(page.locator('.breadcrumbs__item_current')).toContainText('Результаты поиска');
});

test('all visible catalog actions have consistent usable dimensions', async ({ page }) => {
	await visit(page, '/shop/');
	const buttons = page.locator('.catalog-card:visible .catalog-card__buy:visible, .catalog-card:visible .catalog-card__details:visible');
	expect(await buttons.count()).toBeGreaterThan(1);
	const sizes = await buttons.evaluateAll((nodes) => nodes.map((node) => {
		const box = node.getBoundingClientRect();
		return { width: Math.round(box.width), height: Math.round(box.height) };
	}));
	expect(sizes.every(({ width, height }) => width >= 44 && height >= 32)).toBeTruthy();
});

test('mobile catalog traps focus and returns it to its trigger', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile-chromium', 'mobile drawer state');
	await visit(page, '/');
	const trigger = page.locator('.mobile-nav__burger:visible').first();
	await trigger.focus();
	await trigger.press('Enter');
	await expect(page.locator('.catalog__nav')).toHaveClass(/active/);
	for (let index = 0; index < 12; index += 1) {
		await page.keyboard.press('Tab');
		expect(await page.evaluate(() => document.querySelector('.catalog__nav')?.contains(document.activeElement))).toBeTruthy();
	}
	await page.keyboard.press('Escape');
	await expect(page.locator('.catalog__nav')).not.toHaveClass(/active/);
	await expect(trigger).toBeFocused();
});

test('account auth switch remains keyboard reachable and ARIA-valid', async ({ page }) => {
	await visit(page, '/my-account/');
	const switcher = page.getByRole('button', { name: 'Зарегистрироваться' });
	await expect(switcher).not.toHaveAttribute('tabindex', '-1');
	await expect(switcher).not.toHaveAttribute('aria-selected');
	await switcher.click();
	await expect(page.locator('[data-auth-panel="register"]')).toBeVisible();
	const results = await new AxeBuilder({ page }).include('.account-page').analyze();
	expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact))).toEqual([]);
});

test('add-to-cart prevents duplicate requests and rolls back after failure', async ({ page }) => {
	await visit(page, '/shop/');
	const button = page.locator('.catalog-card__buy.ajax_add_to_cart:visible').first();
	test.skip(await button.count() === 0, 'no AJAX simple product in local fixture');
	let requests = 0;
	await page.route(/wc-ajax=add_to_cart/, async (route) => {
		requests += 1;
		await new Promise((resolve) => setTimeout(resolve, 250));
		await route.abort('failed');
	});
	const original = (await button.locator('.catalog-card__buy-label').innerText()).trim();
	await button.dblclick({ delay: 20 });
	await expect.poll(() => requests).toBe(1);
	await expect(button).not.toHaveAttribute('aria-busy', 'true');
	await expect(button.locator('.catalog-card__buy-label')).toHaveText(original);
});

test('successful add-to-cart changes action into a working cart link', async ({ page }) => {
	await visit(page, '/shop/');
	const button = page.locator('.catalog-card__buy.ajax_add_to_cart:visible').first();
	test.skip(await button.count() === 0, 'no AJAX simple product in local fixture');
	await button.click();
	await expect(button).toHaveAttribute('data-cart-state', 'in-cart');
	await expect(button).toHaveAttribute('data-cart-request', 'idle');
	await expect(button.locator('.catalog-card__buy-label')).toHaveText('В корзине');
	const addedNotice = page.locator('.catalog-cart-notice');
	await expect(addedNotice.getByText('Добавлено в корзину')).toBeVisible();
	await addedNotice.locator('.catalog-cart-notice__close').click();
	await page.waitForTimeout(550);
	await Promise.all([
		page.waitForURL(/\/cart\/?$/),
		button.click(),
	]);
	await expect(page.locator('.woocommerce-cart-form')).toBeVisible();
	await expect(page.locator('.qty').first()).toHaveValue('1');
});

test('invalid checkout coupon produces a visible WooCommerce error', async ({ page }) => {
	await visit(page, '/shop/');
	const button = page.locator('.catalog-card__buy.ajax_add_to_cart:visible').first();
	test.skip(await button.count() === 0, 'no AJAX simple product in local fixture');
	await button.click();
	await expect(button).toHaveAttribute('data-cart-state', 'in-cart');
	await visit(page, '/checkout/');
	const toggle = page.locator('[data-checkout-coupon-toggle]');
	await expect(toggle).toBeVisible();
	await toggle.click();
	await page.locator('[data-checkout-coupon] input').fill('definitely-invalid-paper-audit');
	await page.locator('[data-checkout-coupon-apply]').click();
	await expect(page.locator('.woocommerce-error, [role="alert"]')).toContainText(/купон|coupon/iu);
	await expect(page.locator('[data-checkout-coupon-apply]')).toBeEnabled();
});

test('representative public templates have no serious Axe violations', async ({ page }) => {
	for (const path of ['/', '/shop/', '/product/microsoft-office-2024-ltsc-professional-plus/', '/cart/', '/my-account/', '/articles/', '/faq/', '/download/', '/distribution/', '/?s=windows']) {
		await visit(page, path);
		const results = await new AxeBuilder({ page }).exclude('[data-nosnippet]').analyze();
		const blocking = results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact));
		expect(blocking, `${path}: ${blocking.map((item) => `${item.id} (${item.nodes.length})`).join(', ')}`).toEqual([]);
	}
});

test('mobile product uses Paper image and related-card geometry', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile-chromium', 'mobile Paper measurements');
	await visit(page, '/product/microsoft-office-2024-ltsc-professional-plus/');
	const image = await page.locator('.product-images').boundingBox();
	expect(Math.round(image.width)).toBe(350);
	expect(Math.round(image.height)).toBe(218);
	const cards = page.locator('.product-upsells .catalog-card:visible');
	if (await cards.count()) {
		const widths = await cards.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().width)));
		expect(widths.every((width) => width === 350)).toBeTruthy();
	}
});
