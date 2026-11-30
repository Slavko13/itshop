import { mkdir, readFile } from 'node:fs/promises';
import nodePath from 'node:path';
import { expect, test } from '@playwright/test';
import { waitForStablePage } from './helpers.mjs';

const cases = [
	{ id: '149R-0', width: 1440, height: 1147, kind: 'cart' },
	{ id: '14FL-0', width: 390, height: 1586, kind: 'cart' },
	{ id: '14JK-0', width: 1440, kind: 'empty-cart' },
	{ id: '14NI-0', width: 390, kind: 'empty-cart' },
	{ id: '14PT-0', width: 1440, height: 1445, kind: 'checkout' },
	{ id: '14V5-0', width: 390, height: 2311, kind: 'checkout' },
	{ id: '14ZU-0', width: 1440, kind: 'disclosures' },
	{ id: '155N-0', width: 390, kind: 'disclosures' },
	{ id: '15BG-0', width: 1440, kind: 'account' },
	{ id: '15GR-0', width: 390, kind: 'account' },
	{ id: '15M2-0', width: 1440, kind: 'mismatch' },
	{ id: '15RI-0', width: 390, kind: 'mismatch' },
];

const localOrigin = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(localOrigin.hostname);

async function closeCookieNotice(page) {
	const accept = page.locator('#cn-accept-cookie');
	if (await accept.isVisible()) {
		await accept.click();
		await expect(page.locator('#cookie-notice')).toBeHidden();
	}
}

async function addSimpleProduct(page) {
	await page.goto('/shop/', { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	await closeCookieNotice(page);
	const button = page.locator('.catalog-card__buy.ajax_add_to_cart:visible').first();
	test.skip(await button.count() === 0, 'no AJAX simple product in local fixture');
	const id = await button.getAttribute('data-product_id');
	await button.click();
	const added = page.locator(`.catalog-card__buy[data-product_id="${id}"][data-cart-state="in-cart"]`);
	await expect(added.or(page.locator('.woocommerce-cart-form'))).toBeVisible();
}

async function loginWithFixture(page) {
	await page.goto('/my-account/', { waitUntil: 'domcontentloaded' });
	await closeCookieNotice(page);
	await page.locator('#username').fill(process.env.ITSOFT_ACCOUNT_USER || 'itsoft-paper-account-owner');
	await page.locator('#password').fill(process.env.ITSOFT_ACCOUNT_PASSWORD);
	await page.locator('button[name="login"]').click();
	await expect(page.locator('.account-page--customer')).toBeVisible();
}

async function reproduceEmailMismatch(page, capture) {
	const secondError = capture ? '' : '<li>Проверьте контактный телефон.</li>';
	await page.route(url => url.searchParams.get('wc-ajax') === 'checkout', route => route.fulfill({
		json: {
			result: 'failure',
			messages: `<ul class="woocommerce-error" role="alert"><li>Адреса электронной почты не совпадают.</li>${secondError}</ul>`,
			refresh: false,
			reload: false,
		},
	}));
	const email = page.locator('#billing_email');
	const confirmation = page.locator('#billing_email_confirm');
	await email.fill('anna@example.test');
	await confirmation.fill('ana@example.test');
	await page.locator('#place_order').click();
	const summary = page.locator('.paper-checkout__main .paper-checkout__error-notice');
	await expect(summary).toContainText('Проверьте данные');
	if (!capture) await expect(summary).toContainText('Проверьте контактный телефон.');
	await expect(confirmation).toHaveAttribute('aria-describedby', /paper-checkout-email-mismatch/u);
	await expect(confirmation).toHaveCSS('border-top-color', 'rgb(165, 39, 69)');
	await expect(page.locator('.paper-checkout__field-error')).toHaveText('Адреса электронной почты не совпадают.');
	await page.evaluate(() => {
		window.jQuery('html, body').stop(true, false);
		window.scrollTo({ top: 0, behavior: 'instant' });
	});
}

for (const item of cases) {
	test(`${item.id} exact viewport capture`, async ({ page }) => {
		if (item.kind === 'account') test.skip(!isLocal || !process.env.ITSOFT_ACCOUNT_PASSWORD, 'Requires an existing local account fixture');
		const directory = nodePath.resolve('artifacts/redesign/parity', item.id);
		const capture = process.env.ITSOFT_WRITE_PAPER_CAPTURE === '1';
		const height = item.height || (capture ? (await readFile(nodePath.join(directory, 'paper.png'))).readUInt32BE(20) : 900);
		await page.setViewportSize({ width: item.width, height });
		if (item.kind === 'account') {
			await loginWithFixture(page);
			await page.goto('/cart/', { waitUntil: 'domcontentloaded' });
			if (!(await page.locator('.woocommerce-cart-form').count())) await addSimpleProduct(page);
		} else if (item.kind !== 'empty-cart') await addSimpleProduct(page);
		await page.goto(item.kind.endsWith('cart') ? '/cart/' : '/checkout/', { waitUntil: 'domcontentloaded' });
		await waitForStablePage(page);
		await closeCookieNotice(page);
		const target = { cart: '.woocommerce-cart-form', 'empty-cart': '.cart-empty-state' };
		await expect(page.locator(target[item.kind] || 'form.checkout')).toBeVisible();
		if (item.width === 1440 && item.kind !== 'empty-cart') {
			const headerCart = page.locator('.header-main__user .user-nav__cart');
			const count = headerCart.locator('[data-cart-count]');
			await expect(count).toHaveText(/^\d+$/);
			await expect(count).toHaveCSS('height', '18px');
			await expect(count).toHaveCSS('background-color', 'rgb(112, 69, 232)');
			await expect(headerCart.locator('.user-nav__icon-purchase')).toBeVisible();
			const [label, badge] = await Promise.all([headerCart.locator('.user-nav__text').boundingBox(), count.boundingBox()]);
			expect(badge.x - label.x - label.width).toBeCloseTo(7, 0);
			expect(badge.y + badge.height / 2).toBeCloseTo(label.y + label.height / 2, 0);
		}
		if (item.kind === 'cart' && item.width === 390) {
			const row = page.locator('.cart_totals .order-total');
			const amount = row.locator('td');
			const [total, price] = await Promise.all([row.boundingBox(), amount.boundingBox()]);
			expect(total.width).toBe(302);
			expect(total.height).toBe(34);
			expect(price.x + price.width).toBeCloseTo(total.x + total.width, 0);
			const [coupon, button] = await Promise.all([
				page.locator('.paper-cart__actions .coupon').boundingBox(),
				page.getByRole('button', { name: 'Применить', exact: true }).boundingBox(),
			]);
			expect([button.y - coupon.y, button.width, button.height]).toEqual([0, 113, 44]);
		}
		if (item.kind === 'checkout') {
			const confirmation = page.locator('#billing_email_confirm');
			await expect(confirmation).toHaveAttribute('placeholder', 'Повторите адрес');
			await expect(confirmation).toHaveCSS('border-radius', '8px');
			await expect(page.locator('.cart-steps__item--complete .cart-steps__number')).toHaveText('✓');
			await expect(page.locator('.cart-steps__item--complete .cart-steps__number')).toHaveCSS('background-color', 'rgb(112, 69, 232)');
			await expect(page.locator('.paper-checkout__summary')).toHaveCSS('height', '318px');
			const [actions, submit] = await Promise.all([
				page.locator('.paper-checkout__actions-row').boundingBox(),
				page.locator('#place_order').boundingBox(),
			]);
			expect(submit.y).toBeCloseTo(actions.y, 0);
		}
		if (item.kind === 'empty-cart') {
			const catalog = page.locator('.cart-empty-state__button');
			await expect(catalog).toHaveAttribute('href', /\/shop\/?$/);
			if (item.width === 390) await expect(catalog).toHaveCSS('height', '44px');
			await expect(page.locator('.cart-steps')).toHaveCount(0);
		}
		if (item.kind === 'account') {
			const badge = page.locator('.paper-checkout__account-badge');
			await expect(badge).toHaveText('Вы вошли в личный кабинет');
			await expect(badge).toHaveCSS('height', '24px');
		}
		if (item.kind === 'mismatch') await reproduceEmailMismatch(page, capture);
		if (item.kind === 'disclosures') {
			const toggle = page.locator('[data-checkout-coupon-toggle]');
			const note = page.locator('[data-checkout-note-toggle]');
			const panel = page.locator('.paper-checkout__disclosures');
			await expect(panel).toBeHidden();
			await toggle.click();
			await expect(toggle).toHaveAttribute('aria-expanded', 'true');
			const couponInput = panel.getByRole('textbox', { name: 'Код купона', exact: true });
			await expect(couponInput).toBeVisible();
			await expect(panel.locator('[data-checkout-note-toggle]')).toBeVisible();
			await note.check();
			await expect(page.locator('#order_comments')).toBeVisible();
			await expect(page.locator('#order_comments')).toHaveCSS('height', '46px');
			await expect(panel).toBeVisible();
			const couponButton = panel.getByRole('button', { name: 'Применить', exact: true });
			const [couponFieldBounds, couponButtonBounds] = await Promise.all([couponInput.boundingBox(), couponButton.boundingBox()]);
			expect(couponButtonBounds.y).toBeCloseTo(couponFieldBounds.y, 0);
			expect(couponButtonBounds.height).toBe(couponFieldBounds.height);
			if (item.width === 390) {
				const purchaseButton = await page.locator('#place_order').boundingBox();
				const summary = await page.locator('.paper-checkout__summary').boundingBox();
				expect(purchaseButton.y + purchaseButton.height).toBeLessThan(summary.y);
			}
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
		}
		if (capture) {
			await mkdir(directory, { recursive: true });
			await page.screenshot({ path: nodePath.join(directory, 'actual.png'), animations: 'disabled' });
		}
		if (item.kind === 'disclosures') {
			await page.locator('[data-checkout-coupon-toggle]').click();
			const noteToggle = page.locator('[data-checkout-note-toggle]');
			const panel = page.locator('[data-checkout-disclosures]');
			await expect(panel).toBeVisible();
			await noteToggle.focus();
			await noteToggle.press('Space');
			await expect(panel).toBeHidden();
			await expect(page.locator('[data-checkout-optional] [data-checkout-note-toggle]')).toBeFocused();
		}
	});
}
