import { mkdir } from 'node:fs/promises';
import nodePath from 'node:path';
import { expect, test } from '@playwright/test';
import { horizontalOverflow, unbrokenTextOverflow, waitForStablePage } from './helpers.mjs';

async function addSimpleProduct(page) {
	await page.goto('/shop/', { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	const button = page.locator('.catalog-card__buy.ajax_add_to_cart:visible').first();
	test.skip(await button.count() === 0, 'no AJAX simple product in local fixture');
	await button.click();
	await expect(button).toHaveAttribute('data-cart-state', 'in-cart');
}

async function saveEvidence(page, testInfo, name) {
	const directory = nodePath.resolve('artifacts/redesign', testInfo.project.name);
	await mkdir(directory, { recursive: true });
	const file = nodePath.join(directory, `${name}.png`);
	const body = await page.screenshot({ path: file, fullPage: true, animations: 'disabled' });
	await testInfo.attach(name, { body, contentType: 'image/png' });
}

test('populated cart updates quantity, recalculates and reaches empty state', async ({ page }, testInfo) => {
	await addSimpleProduct(page);
	await page.goto('/cart/', { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	await expect(page.locator('.woocommerce-cart-form')).toBeVisible();
	const mobile = page.viewportSize().width < 768;
	const continueShopping = page.getByRole('link', { name: mobile ? 'Продолжить покупки' : 'В каталог', exact: true });
	await expect(continueShopping).toHaveAttribute('href', /\/shop\/$/u);
	const checkout = page.getByRole('link', { name: 'Перейти к оформлению', exact: true });
	await expect(checkout).toHaveCSS('line-height', mobile ? '21px' : '20px');
	await expect(checkout.locator('.cart-action-arrow__' + (mobile ? 'mobile' : 'desktop'))).toBeVisible();
	await expect(checkout.locator('.cart-action-arrow__' + (mobile ? 'desktop' : 'mobile'))).toBeHidden();
	expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
	const itemTitles = page.locator('.paper-cart__name:visible');
	await expect(itemTitles).not.toHaveCount(0);
	const titleOverflow = await unbrokenTextOverflow(itemTitles, 'MicrosoftWindows11ProfessionalEnterpriseLTSCCommercialEdition2024');
	expect(Math.max(...titleOverflow)).toBeLessThanOrEqual(1);
	await saveEvidence(page, testInfo, 'cart-populated');

	const quantity = page.locator('.qty').first();
	await quantity.fill('2');
	const update = page.locator('[name="update_cart"]');
	await expect(update).toBeHidden();
	const updateResponse = page.waitForResponse((response) => response.request().method() === 'POST' && /\/cart\/?/u.test(response.url()));
	await quantity.dispatchEvent('change');
	await updateResponse;
	await expect(page.locator('.qty').first()).toHaveValue('2');
	const updateNotice = page.locator('.woocommerce-message').filter({ hasText: 'Корзина обновлена' });
	if (await updateNotice.count()) await expect(updateNotice).toBeHidden();

	const removal = page.waitForResponse((response) => new URL(response.url()).searchParams.has('remove_item'));
	await page.locator('.paper-cart__remove a.remove').first().click({ noWaitAfter: true });
	const removalResponse = await removal;
	expect(removalResponse.status()).toBeLessThan(400);
	await expect(page.locator('.cart-page--empty, .cart-empty-state, .cart-empty').first()).toBeVisible();
	const emptyAction = page.locator('.cart-empty-state').getByRole('link', { name: 'Перейти в каталог', exact: true });
	await expect(emptyAction.locator('.cart-action-arrow__' + (mobile ? 'mobile' : 'desktop'))).toBeVisible();
	await saveEvidence(page, testInfo, 'cart-empty-after-remove');
});

test('populated checkout renders Paper state and blocks incomplete submit', async ({ page }, testInfo) => {
	await addSimpleProduct(page);
	await page.goto('/checkout/', { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	await expect(page.locator('form.checkout')).toBeVisible();
	expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
	await saveEvidence(page, testInfo, 'checkout-populated');

	const placeOrder = page.locator('#place_order');
	await expect(placeOrder).toBeVisible();
	await placeOrder.click();
	const missing = page.locator('#billing_email_confirm');
	await expect(missing).toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('.woocommerce-error li[data-itsoft-required]').first()).toBeAttached();
	await expect(page.locator('.woocommerce-error li[data-itsoft-required]:visible')).toHaveCount(0);
	await expect(page.locator('.checkout-inline-error-message:visible').filter({ hasText: /обязательное поле/u })).toHaveCount(0);
	await expect(page).toHaveURL(/\/checkout\/?$/);
});

test('three guest add flows share the same cart and checkout, even after a stale cart document', async ({ page }) => {
	const emptyResponse = await page.goto('/cart/');
	await expect(page.locator('.cart-empty-state')).toBeVisible();
	const emptyDocument = await emptyResponse.text();
	expect(emptyResponse.headers()['cache-control']).toMatch(/no-store/u);
	const closeCookie = page.locator('#cn-close-notice');
	if (await closeCookie.isVisible()) await closeCookie.click();

	const repairRequests = [];
	page.on('request', (request) => {
		if (new URL(request.url()).searchParams.has('itsoft-cart-refresh')) repairRequests.push(request.url());
	});
	await page.route((url) => url.pathname === '/cart/' && url.search === '', (route) => (
		route.fulfill({ contentType: 'text/html', body: emptyDocument })
	), { times: 1 });

	await page.goto('/product-category/microsoft-office/');
	const variableCard = page.locator('.catalog-card[data-product-variations]').filter({ hasText: 'Microsoft Office 2021 Professional Plus' }).first();
	await variableCard.locator('[data-variation-action="quick"]').click();
	const dialog = page.getByRole('dialog', { name: 'Купить в 1 клик' });
	const linkedKey = dialog.getByRole('radio', { name: /С привязкой/u });
	await linkedKey.click();
	await dialog.locator('.variation-picker__submit').click();
	const rows = page.locator('.woocommerce-cart-form .cart_item');
	await expect(rows).toHaveCount(1);
	await expect(rows).toContainText('С привязкой');
	await expect(page).toHaveURL(/\/cart\/$/u);
	expect(repairRequests).toHaveLength(1);

	await page.goto('/shop/');
	const simple = page.locator('.catalog-card:not([data-product-variations]):visible .catalog-card__quick-buy:visible').first();
	await simple.click();
	await expect(rows).toHaveCount(2);

	await page.goto('/shop/');
	const ajaxCandidate = page.locator('.catalog-card__buy.ajax_add_to_cart:not([data-cart-state="in-cart"]):visible').first();
	const ajaxProductId = await ajaxCandidate.getAttribute('data-product_id');
	const ajax = page.locator(`.catalog-card__buy[data-product_id="${ajaxProductId}"]:visible`).first();
	await ajax.click();
	await expect(ajax).toHaveAttribute('data-cart-state', 'in-cart');
	await page.goto('/cart/');
	await expect(rows).toHaveCount(3);
	await expect(rows.locator('.qty')).toHaveCount(3);
	for (const quantity of await rows.locator('.qty').all()) await expect(quantity).toHaveValue('1');
	await page.reload();
	await expect(rows).toHaveCount(3);
	const actions = await page.locator('.paper-cart__actions').boundingBox();
	const lastItem = await rows.last().boundingBox();
	expect(actions.y).toBeGreaterThanOrEqual(lastItem.y + lastItem.height - 1);
	const lastTitle = rows.last().locator('.paper-cart__name');
	await lastTitle.scrollIntoViewIfNeeded();
	await expect(lastTitle).toBeInViewport();
	const names = await rows.locator('.paper-cart__name').allTextContents();
	const total = await page.locator('.cart_totals .order-total .woocommerce-Price-amount').innerText();
	await page.locator('.wc-proceed-to-checkout .checkout-button').click();
	await expect(page.locator('.paper-order-summary__item strong')).toHaveText(names);
	await expect(page.locator('.paper-order-summary__total .woocommerce-Price-amount')).toHaveText(total);
	await page.reload();
	await expect(page.locator('.paper-order-summary__item')).toHaveCount(3);
	await expect(page.locator('.paper-order-summary__total .woocommerce-Price-amount')).toHaveText(total);
	expect(repairRequests).toHaveLength(1);

	await page.goto('/cart/');
	for (const remaining of [2, 1, 0]) {
		await rows.locator('.paper-cart__remove a.remove').first().click();
		await expect(rows).toHaveCount(remaining);
		if (remaining) await expect(page.locator('.cart-empty-state')).toHaveCount(0);
	}
	await expect(page.locator('.cart-empty-state.wc-empty-cart-message')).toBeVisible();
});

test('guest checkout shows the configured test method or a full-width unavailable notice', async ({ page }, testInfo) => {
	const paymentMode = process.env.ITSOFT_TEST_PAYMENT_MODE;
	test.skip(!['off', 'mock'].includes(paymentMode), 'Run against a local staging fixture with the specified payment mode.');
	await addSimpleProduct(page);
	const closeCookie = page.locator('#cn-close-notice');
	if (await closeCookie.isVisible()) await closeCookie.click();
	const response = await page.goto('/checkout/');
	expect(response.headers()['cache-control']).toMatch(/no-store/u);
	const methods = page.locator('#payment ul.payment_methods');
	if (paymentMode === 'off') {
		await expect(methods.locator('.wc_payment_method')).toHaveCount(0);
		const notice = methods.locator('li > .woocommerce-info');
		await expect(notice).toBeVisible();
		const [listBox, noticeBox] = await Promise.all([methods.boundingBox(), notice.boundingBox()]);
		expect(noticeBox.width / listBox.width).toBeGreaterThan(0.95);
		const lines = await notice.evaluate((element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			return new Set([...range.getClientRects()].map((rect) => rect.top)).size;
		});
		expect(lines).toBeLessThanOrEqual(8);
		await testInfo.attach('unavailable-notice-layout', { body: JSON.stringify({ width: noticeBox.width, listWidth: listBox.width, lines }), contentType: 'application/json' });
	} else {
		await expect(methods.locator('input[name="payment_method"][value="itsoft_lf_mock"]')).toBeChecked();
		await expect(methods.getByText('Тестовая оплата — деньги не списываются')).toBeVisible();
		await expect(page.locator('#place_order')).toBeVisible();
	}
	expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
	await testInfo.attach(`payment-${paymentMode}`, { body: await page.locator('.paper-checkout__panel--payment').screenshot(), contentType: 'image/png' });
});
