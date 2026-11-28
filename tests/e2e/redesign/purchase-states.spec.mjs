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
	const invalid = page.locator('[aria-invalid="true"], .woocommerce-invalid, .woocommerce-error');
	await expect(invalid.first()).toBeVisible();
	await expect(page).toHaveURL(/\/checkout\/?$/);
});
