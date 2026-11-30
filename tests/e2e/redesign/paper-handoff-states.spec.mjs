import { expect, test } from '@playwright/test';
import { horizontalOverflow, waitForStablePage } from './helpers.mjs';

async function visit(page, path) {
	await page.goto(path, { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	expect(await horizontalOverflow(page), `${path} must not overflow horizontally`).toBeLessThanOrEqual(1);
}

test('variable catalog actions require an explicit key type and add exactly once', async ({ page }) => {
	await visit(page, '/product-category/microsoft-office/');
	const card = page.locator('.catalog-card[data-product-variations]:visible').first();
	test.skip(await card.count() === 0, 'local fixture has no variable catalog product');

	const trigger = card.locator('[data-variation-action="cart"]');
	await trigger.click();
	const dialog = page.locator('.variation-picker__dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('heading', { name: 'Выберите тип ключа' })).toBeVisible();
	const submit = dialog.locator('.variation-picker__submit');
	await expect(submit).toBeDisabled();
	await expect(dialog.locator('.variation-picker__total')).toBeHidden();

	const options = dialog.locator('[data-variation-id]');
	expect(await options.count()).toBeGreaterThan(1);
	await options.first().click();
	await expect(options.first()).toHaveAttribute('aria-checked', 'true');
	await expect(submit).toBeEnabled();
	await expect(dialog.locator('.variation-picker__total')).toBeVisible();

	let requests = 0;
	await page.route('**/wp-admin/admin-ajax.php', async (route) => {
		const postData = route.request().postData() || '';
		if (!postData.includes('action=itsoft_add_to_cart')) return route.continue();
		requests += 1;
		const selectedId = Number(new URLSearchParams(postData).get('product_id'));
		await route.fulfill({
			contentType: 'application/json',
			body: JSON.stringify({ success: true, data: { cart: { items_count: 1, items: [{ id: selectedId, quantity: 1 }] } } }),
		});
	});
	await submit.evaluate((button) => {
		button.click();
		button.click();
	});
	await expect.poll(() => requests).toBe(1);
	await expect(page.locator('.variation-picker')).toBeHidden();
	await expect(trigger.locator('.catalog-card__buy-label')).toHaveText('В корзине');
	const addedNotice = page.locator('.catalog-cart-notice');
	await expect(addedNotice.getByText('Добавлено в корзину')).toBeVisible();
	await expect(addedNotice).toContainText('Количество: 1');
	await expect(addedNotice.getByRole('link', { name: 'Перейти в корзину' })).toHaveAttribute('href', /\/cart\/?$/u);
	await page.waitForTimeout(550);
	await trigger.click();
	await expect(page).toHaveURL(/\/cart\/?$/u);
	await expect.poll(() => requests).toBe(1);
});

test('variable picker closes with Escape and returns focus', async ({ page }) => {
	await visit(page, '/product-category/microsoft-office/');
	const trigger = page.locator('.catalog-card[data-product-variations]:visible [data-variation-action="quick"]').first();
	test.skip(await trigger.count() === 0, 'local fixture has no variable catalog product');
	await trigger.focus();
	await trigger.press('Enter');
	await expect(page.locator('.variation-picker__dialog')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('.variation-picker')).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('catalog grid, sidebar and category arrows follow responsive Paper behavior', async ({ page }) => {
	await visit(page, '/shop/');
	const grid = page.locator('.catalog-grid__list');
	await expect(grid).toBeVisible();
	const tracks = await grid.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').filter(Boolean).length);
	const width = page.viewportSize().width;
	const expectedTracks = width <= 900 ? 2 : (width <= 1023 ? 3 : 4);
	expect(tracks).toBe(expectedTracks);

	const mobileToggle = page.locator('.catalog-sidebar__toggle');
	if (width <= 767) {
		await mobileToggle.click();
		await expect(mobileToggle).toHaveAttribute('aria-expanded', 'true');
		await page.keyboard.press('Escape');
		await expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
		await mobileToggle.click();
		await expect(mobileToggle).toHaveAttribute('aria-expanded', 'true');
	} else if (width <= 900) {
		await expect(mobileToggle).toBeHidden();
		await expect(page.locator('.catalog-sidebar__body')).toBeVisible();
		const search = page.locator('.catalog-filters__search');
		const sorting = page.locator('.catalog-filters__ordering');
		await expect(search).toBeVisible();
		await expect(sorting).toBeVisible();
		expect((await search.boundingBox()).y).toBeLessThan((await sorting.boundingBox()).y);
	}

	const categoryToggle = page.locator('.catalog-tree__toggle').first();
	test.skip(await categoryToggle.count() === 0, 'local fixture has no nested catalog category');
	const beforeUrl = page.url();
	const beforeState = await categoryToggle.getAttribute('aria-expanded');
	await categoryToggle.click({ force: width <= 767 });
	await expect(categoryToggle).toHaveAttribute('aria-expanded', beforeState === 'true' ? 'false' : 'true');
	expect(page.url()).toBe(beforeUrl);
});

test('catalog search has its own exact empty state and clear action', async ({ page }) => {
	await visit(page, '/?s=paper-no-such-license-92841&post_type=product');
	await expect(page.getByRole('heading', { level: 1, name: 'Поиск по каталогу' })).toBeVisible();
	const empty = page.locator('.catalog-empty');
	await expect(empty.getByRole('heading', { name: 'Ничего не найдено' })).toBeVisible();
	await expect(empty).toContainText('Проверьте написание или введите другое название программы.');
	await expect(empty.getByRole('link', { name: 'Очистить поиск' })).toHaveAttribute('href', /\/shop\/?$/u);
});

test('catalog search retries the same query after a temporary response failure', async ({ page }) => {
	await visit(page, '/shop/');
	let requests = 0;
	await page.route((url) => url.searchParams.get('s') === 'Windows 11' && url.searchParams.get('post_type') === 'product', async (route) => {
		requests += 1;
		if (requests === 1) await route.fulfill({ status: 503, body: 'Isolated local retry fixture' });
		else await route.continue();
	});

	const input = page.locator('.catalog-filters__input');
	await input.fill('Windows 11');
	await input.press('Enter');
	const error = page.locator('.catalog-search-error');
	await expect(error).toBeVisible();
	await expect(error.getByRole('heading', { name: 'Не удалось загрузить товары' })).toBeVisible();
	await expect(input).toHaveValue('Windows 11');
	await expect(page.locator('.catalog-grid')).toBeHidden();
	await error.getByRole('button', { name: 'Повторить поиск' }).click();
	await expect(page).toHaveURL(/s=Windows\+11/u);
	await expect(error).toBeHidden();
	await expect(page.locator('.catalog-grid .catalog-card').first()).toBeVisible();
	expect(requests).toBe(2);
	await input.fill('Office');
	await expect(page.locator('.catalog-filters__search .search-suggestions--open')).toBeVisible();

	await page.goBack();
	await expect(page.locator('.catalog__title')).toHaveText('Каталог лицензионного ПО');
});

test('variable quick buy adds exactly once and opens the cart', async ({ page }) => {
	await visit(page, '/product-category/microsoft-office/');
	const trigger = page.locator('.catalog-card[data-product-variations]:visible [data-variation-action="quick"]').first();
	test.skip(await trigger.count() === 0, 'local fixture has no variable catalog product');
	let requests = 0;
	await page.route('**/wp-admin/admin-ajax.php', async (route) => {
		const postData = route.request().postData() || '';
		if (!postData.includes('action=itsoft_add_to_cart')) return route.continue();
		requests += 1;
		await route.fulfill({
			contentType: 'application/json',
			body: JSON.stringify({ success: true, data: { cart: { items_count: 1, items: [] } } }),
		});
	});
	await trigger.click();
	const dialog = page.locator('.variation-picker__dialog');
	await expect(dialog.getByRole('heading', { name: 'Купить в 1 клик' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Перейти в корзину' })).toBeDisabled();
	await dialog.locator('[data-variation-id]').first().click();
	await Promise.all([
		page.waitForURL(/\/cart\/?$/u),
		dialog.locator('.variation-picker__submit').click(),
	]);
	expect(requests).toBe(1);
});

test('real variable quick buy preserves the selected key in the cart', async ({ page }) => {
	await visit(page, '/product-category/microsoft-office/');
	const cookieClose = page.locator('#cn-close-notice');
	if (await cookieClose.isVisible()) await cookieClose.click();
	const trigger = page.locator('.catalog-card[data-product-variations]:visible [data-variation-action="quick"]').first();
	test.skip(await trigger.count() === 0, 'local fixture has no variable catalog product');
	await trigger.click();
	const dialog = page.locator('.variation-picker__dialog');
	const option = dialog.locator('[data-variation-id]').first();
	const selectedLabel = (await option.locator('.variation-picker__option-label').innerText()).trim();
	await option.click();
	await Promise.all([
		page.waitForURL((url) => url.pathname.replace(/\/+$/u, '') === '/cart'),
		dialog.locator('.variation-picker__submit').click(),
	]);
	await expect(page.locator('.woocommerce-cart-form')).toBeVisible();
	await expect(page.locator('.woocommerce-cart-form .cart_item')).toHaveCount(1);
	await expect(page.locator('.woocommerce-cart-form')).toContainText(selectedLabel);
	await expect(page.locator('.woocommerce-cart-form .qty')).toHaveValue('1');
});

test('real simple quick buy opens a one-item cart', async ({ page }) => {
	await visit(page, '/shop/');
	const cookieClose = page.locator('#cn-close-notice');
	if (await cookieClose.isVisible()) await cookieClose.click();
	const trigger = page.locator('.catalog-card:not([data-product-variations]):visible .catalog-card__quick-buy:visible').first();
	test.skip(await trigger.count() === 0, 'local fixture has no simple quick-buy product');
	await Promise.all([
		page.waitForURL((url) => url.pathname.replace(/\/+$/u, '') === '/cart'),
		trigger.click(),
	]);
	await expect(page.locator('.woocommerce-cart-form')).toBeVisible();
	await expect(page.locator('.woocommerce-cart-form .cart_item')).toHaveCount(1);
	await expect(page.locator('.woocommerce-cart-form .qty')).toHaveValue('1');
	expect(new URL(page.url()).searchParams.has('add-to-cart')).toBeFalsy();
	await page.reload();
	await expect(page.locator('.woocommerce-cart-form .qty')).toHaveValue('1');
});

test('variable picker keeps the selection open after an add error', async ({ page }) => {
	await visit(page, '/product-category/microsoft-office/');
	const trigger = page.locator('.catalog-card[data-product-variations]:visible [data-variation-action="quick"]').first();
	test.skip(await trigger.count() === 0, 'local fixture has no variable catalog product');
	await page.route('**/wp-admin/admin-ajax.php', async (route) => {
		const postData = route.request().postData() || '';
		if (!postData.includes('action=itsoft_add_to_cart')) return route.continue();
		await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false }) });
	});
	await trigger.click();
	const dialog = page.locator('.variation-picker__dialog');
	await dialog.locator('[data-variation-id]').first().click();
	await dialog.locator('.variation-picker__submit').click();
	await expect(dialog).toBeVisible();
	await expect(dialog.locator('.variation-picker__error')).toBeVisible();
	await expect(dialog.locator('.variation-picker__submit')).toBeEnabled();
	await expect(page).not.toHaveURL(/\/cart\/?$/u);
});

test('catalog uses the Paper page navigation without the legacy loader', async ({ page }) => {
	let pageTwoRequests = 0;
	page.on('request', (request) => {
		if (request.isNavigationRequest() && new URL(request.url()).pathname === '/shop/page/2/') pageTwoRequests += 1;
	});
	await visit(page, '/shop/');
	const grid = page.locator('[data-catalog-grid]');
	test.skip(Number(await grid.getAttribute('data-max-pages')) < 2, 'local fixture has only one catalog page');
	await expect(grid).toHaveAttribute('data-pagination-mode', 'pages');
	await expect(grid.locator('.catalog-grid__sentinel')).toBeHidden();
	await expect(grid.locator('.catalog-grid__more')).toBeHidden();
	const secondPage = grid.locator('.catalog-grid__pagination a').filter({ hasText: /^2$/u }).first();
	await Promise.all([
		page.waitForURL(/\/shop\/page\/2\/?$/u),
		secondPage.click(),
	]);
	expect(pageTwoRequests).toBe(1);
	await expect(page.locator('[data-catalog-grid]')).toHaveAttribute('data-current-page', '2');
	await expect(page.locator('.catalog-grid__pagination .page-numbers.current')).toHaveText('2');
});

test('catalog sorting preserves the product search and resets pagination', async ({ page }) => {
	await visit(page, '/?s=windows&post_type=product&paged=1');
	const cookieClose = page.locator('#cn-close-notice');
	if (await cookieClose.isVisible()) await cookieClose.click();
	const sortButton = page.locator('.catalog-sort__button');
	await sortButton.click();
	const cheaper = page.locator('.catalog-sort__option[data-value="price"]');
	await expect(cheaper).toBeVisible();
	await Promise.all([
		page.waitForURL((url) => url.searchParams.get('orderby') === 'price'),
		cheaper.click(),
	]);
	const url = new URL(page.url());
	expect(url.searchParams.get('s')).toBe('windows');
	expect(url.searchParams.get('post_type')).toBe('product');
	expect(url.searchParams.get('orderby')).toBe('price');
	expect(url.searchParams.has('paged')).toBeFalsy();
	const selectedLabel = sortButton.locator('.catalog-sort__label');
	await expect(selectedLabel).toBeVisible();
	await expect(selectedLabel).toHaveText('Сначала дешевле');
	await page.evaluate(() => document.fonts.ready);
	expect(await selectedLabel.evaluate((label) => label.scrollWidth - label.clientWidth)).toBeLessThanOrEqual(1);
	const count = page.locator('.catalog-filters__results > span');
	await expect(count).toBeVisible();
	await expect(count).toHaveText(/^\d+\sтовар(?:а|ов)?$/u);
	await page.reload({ waitUntil: 'domcontentloaded' });
	await expect(selectedLabel).toBeVisible();
	await expect(selectedLabel).toHaveText('Сначала дешевле');
});

test('the Windows category shows the chosen sort after returning from a product', async ({ page }) => {
	await visit(page, '/product-category/microsoft-windows/?orderby=price');
	const archive = page.locator('.catalog--compact-category');
	const label = archive.locator('.catalog-sort__label');
	const count = archive.locator('.catalog-filters__results > span');
	await expect(label).toBeVisible();
	await expect(label).toHaveText('Сначала дешевле');
	await expect(count).toBeVisible();
	await archive.locator('.catalog-card__link').first().click();
	await expect(page).toHaveURL(/\/product\//u);
	await page.goBack();
	await expect(page).toHaveURL(/orderby=price/u);
	await expect(label).toBeVisible();
	await expect(label).toHaveText('Сначала дешевле');
	await page.evaluate(() => document.fonts.ready);
	expect(await label.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
});

test('catalog final page keeps product ids unique and restores navigation', async ({ page }) => {
	await visit(page, '/shop/');
	const grid = page.locator('[data-catalog-grid]');
	const maxPages = Number(await grid.getAttribute('data-max-pages'));
	test.skip(maxPages < 2, 'local fixture has only one catalog page');
	await visit(page, `/shop/page/${maxPages}/`);
	await expect(grid).toHaveAttribute('data-current-page', String(maxPages));
	await expect(grid.locator('.catalog-grid__sentinel')).toBeHidden();
	await expect(grid.locator('.catalog-grid__more')).toBeHidden();
	const ids = await grid.locator('.catalog-card').evaluateAll((cards) => cards.map((card) => card.dataset.productId));
	expect(new Set(ids).size).toBe(ids.length);
	const lastCard = grid.locator('.catalog-card').last();
	const productLink = lastCard.locator('.catalog-card__link');
	await productLink.scrollIntoViewIfNeeded();
	await Promise.all([
		page.waitForURL(/\/product\//u),
		productLink.click(),
	]);
	await page.goBack({ waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	await expect(grid.locator('.catalog-card')).toHaveCount(ids.length);
	await expect(page).toHaveURL(new RegExp(`/shop/page/${maxPages}/?$`, 'u'));
	await expect(grid).toHaveAttribute('data-current-page', String(maxPages));
	await expect(lastCard).toBeInViewport();
});

test('product reviews load 5 then all 8 without duplicates', async ({ page }) => {
	await visit(page, '/product/microsoft-office-2024-ltsc-professional-plus/');
	const section = page.locator('[data-product-reviews]');
	await expect(section).toHaveAttribute('data-per-page', '5');
	const total = Number(await section.getAttribute('data-total'));
	test.skip(total !== 8, 'run scripts/setup-paper-review-fixture.php in the isolated local database');
	const cards = section.locator('[data-review-id]');
	await expect(cards).toHaveCount(5);
	await expect(section.locator('[data-reviews-status]')).toHaveText('Показано 5 из 8 отзывов');
	const more = section.locator('[data-reviews-more]');
	await expect(more).toHaveText('Показать ещё 3 отзыва');
	await more.scrollIntoViewIfNeeded();
	const beforeScroll = await section.evaluate(() => window.scrollY);
	await more.click();
	await expect(cards).toHaveCount(8);
	await expect(section.locator('[data-reviews-status]')).toHaveText('Показаны все 8 отзывов');
	await expect(more).toBeHidden();
	const ids = await cards.evaluateAll((reviews) => reviews.map((review) => review.dataset.reviewId));
	expect(new Set(ids).size).toBe(8);
	expect(await section.evaluate(() => window.scrollY)).toBe(beforeScroll);
});

test('cookie consent uses the approved Paper copy and remains inside the viewport', async ({ page, context }) => {
	await context.clearCookies();
	await visit(page, '/');
	const notice = page.locator('#cookie-notice');
	test.skip(await notice.count() === 0, 'Cookie Notice plugin is disabled in the local fixture');
	await expect(notice).toContainText('Яндекс.Метрика');
	await expect(notice.getByRole('link', { name: 'согласие на обработку персональных данных' })).toHaveAttribute('href', '/terms/');
	await expect(notice.getByRole('link', { name: 'Политике обработки персональных данных' })).toHaveAttribute('href', '/privacy/');
	await expect(notice.getByRole('button', { name: 'Соглашаюсь' }).or(notice.getByRole('link', { name: 'Соглашаюсь' }))).toBeVisible();
	const box = await notice.boundingBox();
	const viewport = page.viewportSize();
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
});

test('cookie accept survives navigation and close does not grant consent', async ({ page, context }) => {
	await context.clearCookies();
	await visit(page, '/shop/');
	const notice = page.locator('#cookie-notice');
	test.skip(await notice.count() === 0, 'Cookie Notice plugin is disabled in the local fixture');
	const counterId = await page.evaluate(() => Number(window.ITSOFT_METRIKA?.counterId || 0));
	const accept = notice.locator('#cn-accept-cookie');
	await accept.click();
	await expect(notice).toBeHidden();
	const savedDecision = async () => (await context.cookies())
		.filter((cookie) => cookie.name === 'cookie_notice_accepted')
		.map(({ path, value }) => ({ path, value }));
	await expect.poll(savedDecision).toEqual([{ path: '/', value: 'true' }]);
	if (counterId) {
		await expect.poll(() => page.locator('script[src*="mc.yandex.ru/metrika/tag.js"]').count()).toBe(1);
	}
	for (const route of ['/', '/privacy/', '/cart/', '/shop/']) {
		await visit(page, route);
		await expect(page.locator('body')).toHaveClass(/\bcookies-accepted\b/);
		await expect(notice).toBeHidden();
	}

	await context.clearCookies();
	await page.reload({ waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	const freshNotice = page.locator('#cookie-notice');
	await expect(freshNotice).toBeVisible();
	await freshNotice.locator('#cn-close-notice').click();
	await expect(freshNotice).toBeHidden();
	await expect.poll(savedDecision).toEqual([{ path: '/', value: 'false' }]);
	await visit(page, '/');
	await expect(page.locator('body')).toHaveClass(/\bcookies-refused\b/);
	await expect(notice).toBeHidden();
	if (counterId) {
		await expect(page.locator('script[src*="mc.yandex.ru/metrika/tag.js"]')).toHaveCount(0);
	}
	if (new URL(page.url()).hostname === 'localhost') {
		await context.addCookies([{ name: 'cookie_notice_accepted', value: 'true', domain: 'localhost', path: '/shop' }]);
		await visit(page, '/shop/');
		await expect.poll(savedDecision).toEqual([{ path: '/', value: 'false' }]);
		await expect(page.locator('body')).toHaveClass(/\bcookies-refused\b/);
		await expect(notice).toBeHidden();
	}
});

test('header search opens with focus and Escape returns focus to its trigger', async ({ page }) => {
	await visit(page, '/');
	const cookieClose = page.locator('#cn-close-notice');
	if (await cookieClose.isVisible()) await cookieClose.click();
	const trigger = page.locator('.header-main__row .search__mobile-button:visible').first();
	await trigger.focus();
	await trigger.press('Enter');
	const search = page.locator('.header-main__search');
	await expect(search).toHaveClass(/active/u);
	await expect(search.locator('.search__input')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(search).not.toHaveClass(/active/u);
	await expect(trigger).toBeFocused();
});

test('empty header search offers the two mapped categories until a query is entered', async ({ page }) => {
	await visit(page, '/');
	const search = page.locator('.header-main__search');
	await search.locator('.search__mobile-button').click();
	const input = search.locator('.search__input');
	const categories = search.getByRole('region', { name: 'Категории' });
	await expect(input).toBeFocused();
	await expect(categories).toBeVisible();
	await expect(categories.getByRole('link', { name: 'Microsoft Office' })).toHaveAttribute('href', /microsoft-office\/?$/u);
	await expect(categories.getByRole('link', { name: 'Microsoft Windows' })).toHaveAttribute('href', /microsoft-windows\/?$/u);
	await expect(search.locator('.search__submit')).toBeDisabled();
	await input.fill('Windows');
	await expect(categories).toBeHidden();
	await expect(search.locator('.search__submit')).toBeEnabled();
	await input.clear();
	await expect(categories).toBeVisible();
	await expect(search.locator('.search__submit')).toBeDisabled();
});

test('out-of-stock product keeps the exact Paper state without a purchase action', async ({ page }) => {
	await visit(page, '/product/windows-11-pro-professionalnaya/');
	await expect(page.locator('.product-stock')).toContainText('Нет в наличии');
	await expect(page.locator('.product-purchase .cart__btn')).toBeDisabled();
	await expect(page.locator('.product-purchase .cart__btn')).toContainText('Нет в наличии');
	await expect(page.locator('.product-purchase__checkout')).toBeDisabled();
});
