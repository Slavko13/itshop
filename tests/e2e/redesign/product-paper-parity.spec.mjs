import { expect, test } from '@playwright/test';

const office2021 = '/product/microsoft-office-2021-professional-plus/';
const office2024 = '/product/microsoft-office-2024-ltsc-professional-plus/';

test('product breadcrumbs keep their destinations and use the compact Paper trail on mobile', async ({ page }) => {
	const mobile = page.viewportSize().width <= 767;
	for (const { path, desktopEnd, homeOnMobile } of [
		{ path: office2024, desktopEnd: 'Microsoft Office 2024 LTSC Professional Plus', homeOnMobile: true },
		{ path: office2021, desktopEnd: 'Office 2021', homeOnMobile: false },
	]) {
		await page.goto(path);
		const trail = page.locator('.product-page').getByRole('navigation', { name: 'Хлебные крошки' });
		await expect(trail.getByRole('link', { name: 'Каталог' })).toHaveAttribute('href', /\/shop\/$/);
		await expect(trail.getByRole('link', { name: 'Microsoft Office', exact: true })).toHaveAttribute('href', /\/microsoft-office\/$/);
		const expected = mobile
			? [...(homeOnMobile ? ['Главная'] : []), 'Каталог', 'Microsoft Office']
			: ['Главная', 'Каталог', 'Microsoft Office', desktopEnd];
		await expect(trail.locator('.breadcrumbs__item:visible')).toHaveText(expected);
		if (path === office2021 && !mobile) {
			await expect(trail.getByRole('link', { name: desktopEnd })).toHaveAttribute('href', /\/office-2021\/$/);
		}
	}
});

test('Office key selection updates the real price and enables the two distinct purchase actions', async ({ page }) => {
	await page.goto(office2021);
	const purchase = page.locator('.product-purchase');
	const quick = purchase.getByRole('button', { name: 'Купить в 1 клик' });
	const add = purchase.getByRole('button', { name: 'В корзину' });
	await expect(quick).toBeDisabled();
	await expect(add).toBeDisabled();
	await expect(quick).toHaveCSS('min-height', '46px');
	await expect(add).toHaveCSS('min-height', '46px');
	await expect(quick).toHaveCSS('background-color', 'rgb(237, 234, 242)');
	await expect(add).toHaveCSS('color', 'rgb(100, 93, 112)');
	await expect(purchase.locator('.product-stock--available')).toHaveCount(0);
	const width = page.viewportSize().width;
	const gallery = page.locator('.product-images');
	if (width === 1440) {
		expect((await gallery.boundingBox()).width).toBe(552);
		expect((await purchase.boundingBox()).width).toBe(616);
		expect(await page.locator('.product-extra__info').boundingBox()).toMatchObject({ x: 64, y: 743, width: 648 });
		expect(await page.locator('.product-extra__about').boundingBox()).toMatchObject({ x: 728, y: 743, width: 648 });
	}
	if (width === 390) {
		expect((await gallery.boundingBox()).width).toBe(318);
		expect((await purchase.boundingBox()).width).toBe(318);
		expect(await purchase.locator('.product-card__options').boundingBox()).toEqual({ x: 36, y: 506, width: 318, height: 104 });
		expect(await purchase.locator('.product-purchase__actions').boundingBox()).toEqual({ x: 36, y: 624, width: 318, height: 100 });
		await expect(purchase.getByRole('link', { name: 'В чем различия?' })).toBeVisible();
	}
	const option = purchase.getByRole('button', { name: 'Без привязки' });
	const variationId = await option.getAttribute('data-variation-id');
	const expectedPrice = await option.getAttribute('data-price');
	const from = await purchase.locator('.product-purchase__from').boundingBox();
	const startPrice = await purchase.locator('.prices__current').boundingBox();
	expect(Math.abs(from.y - startPrice.y)).toBeLessThan(5);
	const initialOption = await option.boundingBox();
	await option.click();
	await expect(option).toHaveAttribute('aria-pressed', 'true');
	await expect(purchase.locator('[data-variation-selection]')).toContainText('Без привязки');
	await expect(purchase.locator('[data-form-field="variation-id"]')).toHaveValue(variationId);
	await expect(purchase.locator('.prices__current')).toHaveText(expectedPrice);
	await expect(quick).toBeEnabled();
	await expect(add).toBeEnabled();
	await expect(add).toHaveCSS('border-top-color', 'rgb(112, 69, 232)');
	await expect(add).toHaveCSS('background-color', 'rgb(255, 255, 255)');
	expect((await option.boundingBox()).height).toBe(initialOption.height);
});

test('related cards keep distinct actions and fit their container', async ({ page }) => {
	await page.goto(office2024);
	const cards = page.locator('.product-upsells-grid .catalog-card:visible');
	await expect(cards).toHaveCount(3);
	for (const card of await cards.all()) {
		const actions = card.locator('.catalog-card__actions');
		await expect(actions.getByRole('link')).toHaveCount(2);
		const cardBox = await card.boundingBox();
		for (const link of await actions.getByRole('link').all()) {
			const box = await link.boundingBox();
			expect(box.x).toBeGreaterThanOrEqual(cardBox.x - 1);
			expect(box.x + box.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 1);
		}
		await expect(actions.locator('.catalog-card__buy')).toHaveCSS('padding-inline-start', '9px');
		await expect(actions.locator('.catalog-card__buy')).toHaveCSS('padding-inline-end', '9px');
	}
});

test('the product accordion preserves its icon when opening and closing', async ({ page }) => {
	await page.goto(office2021);
	const questions = page.locator('.product-extra__questions [data-faq-trigger]');
	const question = questions.filter({ hasText: 'Есть ли гарантия?' });
	await expect(question).toHaveAttribute('aria-expanded', 'false');
	const chevron = question.locator('.product-extra__faq-icon-open');
	await expect(chevron).toBeVisible();
	await question.click();
	await expect(question).toHaveAttribute('aria-expanded', 'true');
	await expect(chevron).toBeVisible();
	const answerId = await question.getAttribute('aria-controls');
	await expect(page.locator(`#${answerId}`)).toHaveAttribute('aria-hidden', 'false');
	await question.click();
	await expect(question).toHaveAttribute('aria-expanded', 'false');
	await expect(chevron).toBeVisible();
});

test('a variation uses its own image and restores the product photograph for a variant without one', async ({ page }) => {
	await page.goto(office2021);
	const purchase = page.locator('.product-purchase');
	const withImage = purchase.getByRole('button', { name: 'Без привязки', exact: true });
	const withoutImage = purchase.getByRole('button', { name: 'С привязкой', exact: true });
	const galleryLink = page.locator('.product-gallery__main .swiper-slide[data-fancybox]').first();
	const photo = galleryLink.locator('img');
	const source = await photo.getAttribute('src');
	const fullSource = await galleryLink.getAttribute('href');
	const alt = await photo.getAttribute('alt');
	const fixtureUrl = new URL(source, page.url());
	fixtureUrl.searchParams.set('paper-variation-photo', '1');
	await withImage.evaluate((button, image) => {
		Object.assign(button.dataset, { imageSrc: image, imageFull: image, imageAlt: 'Вариант лицензии' });
		delete button.dataset.imageSrcset;
	}, fixtureUrl.href);
	await withoutImage.evaluate((button) => { delete button.dataset.imageSrc; });
	await withImage.click();
	await expect(photo).toHaveAttribute('src', fixtureUrl.href);
	await expect(photo).toHaveAttribute('alt', 'Вариант лицензии');
	await expect(galleryLink).toHaveAttribute('href', fixtureUrl.href);
	await withoutImage.click();
	await expect(photo).toHaveAttribute('src', source);
	await expect(photo).toHaveAttribute('alt', alt);
	await expect(galleryLink).toHaveAttribute('href', fullSource);
});

test('product links resolve the published distribution for both directions of the relation', async ({ page }) => {
	for (const [product, distribution] of [[office2024, 'office-2024-professional-plus-ltsc'], [office2021, 'microsoft-office-2021-professional-plus']]) {
		await page.goto(product);
		const link = page.locator('.product-purchase__download');
		await expect(link).toHaveText('Скачать программу');
		await expect(link).toHaveAttribute('href', new RegExp(`/distribution/${distribution}/?$`, 'u'));
	}
});

test('product quick buy can retry after a cart error and opens step one with one item', async ({ page }) => {
	await page.goto(office2024);
	const quickBuy = page.locator('.product-purchase').getByRole('button', { name: 'Купить в 1 клик' });
	const add = page.locator('.product-purchase [data-cart-action="add"]');
	let addRequests = 0;
	await page.route(/admin-ajax\.php|cart\/add-item/u, async (route) => {
		if (route.request().method() !== 'POST' || !/itsoft_add_to_cart|cart\/add-item/u.test(`${route.request().url()} ${route.request().postData()}`)) {
			await route.continue();
			return;
		}
		addRequests += 1;
		if (addRequests === 1) {
			await route.fulfill({ status: 400, json: { success: false, data: { message: 'Локальная проверка ошибки корзины' } } });
			return;
		}
		await route.continue();
	});
	await quickBuy.click();
	await expect(add).toHaveAttribute('data-cart-state', 'error');
	await expect(quickBuy).toBeEnabled();
	await expect(page).toHaveURL(/\/product\//u);
	await quickBuy.click();
	await expect(page).toHaveURL(/\/cart\/?$/u);
	await expect(page.locator('.woocommerce-cart-form .cart_item')).toHaveCount(1);
	await expect(page.locator('.woocommerce-cart-form .cart_item .qty')).toHaveValue('1');
	expect(addRequests).toBe(2);
});

test('product reviews reject guests in both the interface and WooCommerce submission', async ({ page }) => {
	await page.goto(office2024);
	test.skip(!['localhost', '127.0.0.1', '[::1]'].includes(new URL(page.url()).hostname), 'Local submission guard fixture only');
	const productReviews = page.locator('[data-product-reviews]');
	const productId = await productReviews.getAttribute('data-product-id');
	await expect(productReviews.getByRole('button', { name: /Оставить первый отзыв|Написать отзыв/u })).toHaveCount(0);
	const notice = productReviews.locator('.product-reviews__verify-notice');
	await expect(notice).toBeVisible();
	await expect(notice.getByRole('link', { name: 'Войти в личный кабинет' })).toHaveAttribute('href', /\/my-account\/?$/u);
	await expect(productReviews.getByRole('button', { name: 'Отправить отзыв' })).toHaveCount(0);
	const response = await page.request.post('/wp-comments-post.php', {
		form: { comment_post_ID: productId, author: 'Local verification', email: 'local-review-guard@example.invalid', comment: 'Anonymous review guard', rating: '5' },
		maxRedirects: 0,
	});
	expect(response.status()).toBe(403);
});
