import { test, expect } from '@playwright/test';
import { unbrokenTextOverflow } from './helpers.mjs';

const base = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
const issuedOrder = process.env.ITSOFT_ISSUED_ORDER_ID;
const ownerPassword = process.env.ITSOFT_ACCOUNT_PASSWORD;
const emptyPassword = process.env.ITSOFT_EMPTY_ACCOUNT_PASSWORD;
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
const purchasedProduct = '/product/microsoft-office-2024-dlya-doma/';

async function signIn(page, username, password, { remember = false } = {}) {
	await page.goto('/my-account/');
	const closeCookie = page.locator('#cn-close-notice');
	if (await closeCookie.isVisible()) await closeCookie.click();
	await page.locator('#username').fill(username);
	await page.locator('#password').fill(password);
	if (remember) await page.locator('#rememberme').check();
	await page.locator('button[name="login"]').click();
	await expect(page.locator('.account-page--customer')).toBeVisible({ timeout: 25_000 });
}

test('fixture purchase history keeps status, price and a working order action', async ({ page, context }) => {
	test.skip(!isLocal || !ownerPassword || !/^\d+$/.test(issuedOrder || ''), 'Requires the existing local account-data fixture.');
	await signIn(page, process.env.ITSOFT_ACCOUNT_USER || 'itsoft-paper-account-owner', ownerPassword);
	if (page.viewportSize().width > 820) {
		const email = page.locator('.account-profile-summary > div:first-child dd');
		await expect(email).toBeVisible();
		const emailOverflow = await unbrokenTextOverflow(email, 'customer.for.software.licenses.2026@example-enterprise-domain.test');
		expect(emailOverflow[0]).toBeLessThanOrEqual(1);
	}
	await page.goto('/my-account/orders/');
	await expect(page.getByRole('heading', { name: 'Мои покупки', exact: true })).toBeVisible();
	const panel = page.locator('.account-orders-panel');
	await expect(panel.getByRole('heading', { name: 'История покупок' })).toBeVisible();
	const entry = panel.locator(page.viewportSize().width <= 1080
		? '.account-order-mobile-card' : '.account-orders-table__row:not(.account-orders-table__row--head)')
		.filter({ has: page.locator(`a[href*="/view-order/${issuedOrder}/"]`) });
	await expect(entry.locator('.account-orders-table__meta')).toContainText('₽');
	await expect(entry.locator('.account-order-status')).not.toBeEmpty();
	const view = entry.locator('[class$="action--view"]');
	await expect(view).toHaveText('Открыть покупку');
	await view.click();
	await expect(page).toHaveURL(new RegExp(`/view-order/${issuedOrder}/`));
	await expect(page.locator('.account-order-detail__head h2')).toHaveText(/^Заказ №\s+\d+/);
	const delivery = page.locator('.account-order-detail__delivery');
	const code = delivery.locator('[data-account-license-value]');
	const reveal = delivery.getByRole('button', { name: 'Показать ключ', exact: true });
	await expect(code).toBeHidden();
	await expect(reveal).toHaveCSS('min-height', '44px');
	await reveal.click();
	await expect(code).toBeVisible();
	await expect(code).toHaveText(/\S/);
	await expect(page).toHaveURL(new RegExp(`/view-order/${issuedOrder}/`));
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await delivery.getByRole('button', { name: 'Скопировать ключ', exact: true }).click();
	await expect(delivery.getByText('Ключ скопирован')).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.innerText());
	const longTitle = 'MicrosoftWindows11ProfessionalEnterpriseLTSCCommercialEdition2024';
	const purchaseTitles = page.locator('.account-order-detail__item strong:visible');
	await expect(purchaseTitles).not.toHaveCount(0);
	expect(Math.max(...await unbrokenTextOverflow(purchaseTitles, longTitle))).toBeLessThanOrEqual(1);

	await page.goto('/my-account/licenses/');
	const licenseTitles = page.locator('.account-license-entry__product h3:visible');
	await expect(licenseTitles).not.toHaveCount(0);
	expect(Math.max(...await unbrokenTextOverflow(licenseTitles, longTitle))).toBeLessThanOrEqual(1);
});

test('empty dashboard stays usable through the existing account navigation', async ({ page }) => {
	test.skip(!isLocal || !emptyPassword, 'Requires the existing empty local account fixture.');
	await signIn(page, 'itsoft-paper-account-empty', emptyPassword);
	await expect(page.getByRole('heading', { name: 'Последние покупки' })).toBeVisible();
	const navigation = page.getByRole('navigation', { name: 'Разделы личного кабинета' });
	await expect(navigation.getByRole('link', { name: /Мои покупки/ })).toBeVisible();
	await expect(navigation.locator('a[href*="/licenses/"]')).toHaveCount(0);
	await expect(page.locator('#account-nav-select option[value*="/licenses/"]')).toHaveCount(0);
	const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
	expect(hasOverflow).toBe(false);

	const compact = page.viewportSize().width <= 820;
	const card = page.locator('.account-dashboard-card--orders');
	const action = card.getByRole('link', { name: compact ? 'Мои покупки' : 'Перейти в каталог' });
	await expect(action).toBeVisible();
	await expect(action).toHaveAttribute('href', compact ? /\/my-account\/orders\/$/u : /\/shop\/$/u);
	const button = await action.boundingBox();
	const arrow = await action.locator('svg').boundingBox();
	expect(Math.abs(button.y + button.height / 2 - arrow.y - arrow.height / 2)).toBeLessThanOrEqual(1);

	await page.goto(purchasedProduct);
	const reviews = page.locator('[data-product-reviews]');
	const notice = reviews.locator('.product-reviews__verify-notice');
	await expect(notice).toHaveText('Отзывы могут оставлять покупатели этого товара.');
	await expect(notice.getByRole('link')).toHaveCount(0);
	await expect(reviews.locator('[data-review-form-toggle], [data-review-form]')).toHaveCount(0);
});

test('confirmed buyers can open and close the review form inline without a page jump', async ({ page, context }) => {
	const buyerSession = process.env.ITSOFT_REVIEW_BUYER_SESSION;
	test.skip(!isLocal || (!buyerSession && !ownerPassword), 'Requires the local buyer fixture.');
	if (buyerSession) {
		const { name, value } = JSON.parse(buyerSession);
		await context.addCookies([{ name, value, url: base.origin, httpOnly: true }]);
	} else {
		await signIn(page, process.env.ITSOFT_ACCOUNT_USER || 'itsoft-paper-account-owner', ownerPassword);
	}
	await page.goto(purchasedProduct);
	const reviews = page.locator('[data-product-reviews]');
	const toggle = reviews.getByRole('button', { name: /Оставить первый отзыв|Написать отзыв/u });
	const form = reviews.locator('[data-review-form]');
	await expect(form).toBeHidden();
	await expect(toggle).toHaveAttribute('aria-expanded', 'false');
	await toggle.scrollIntoViewIfNeeded();
	const before = await page.evaluate(() => window.scrollY);
	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await expect(form.getByRole('button', { name: 'Отправить отзыв' })).toBeVisible();
	await expect(toggle).toBeFocused();
	const after = await page.evaluate(() => window.scrollY);
	expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
	await expect(page).toHaveURL(new URL(purchasedProduct, base).href);
	await toggle.press('Enter');
	await expect(form).toBeHidden();
	await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('remembered sign-in and profile controls stay available', async ({ page, context }) => {
	test.skip(!isLocal || !emptyPassword, 'Requires the existing empty local account fixture.');
	await signIn(page, 'itsoft-paper-account-empty', emptyPassword, { remember: true });
	const cookies = await context.cookies();
	const loggedIn = cookies.find(cookie => cookie.name.startsWith('wordpress_logged_in_'));
	expect(loggedIn?.expires).toBeGreaterThan(Date.now() / 1000 + 86_400);

	await page.goto('/my-account/edit-account/');
	const form = page.locator('.account-profile-form');
	const compact = page.viewportSize().width <= 820;
	for (const id of ['account_first_name', 'account_last_name', 'account_email', 'billing_phone']) {
		const field = form.locator('#' + id);
		await expect(field).toBeVisible();
		await expect(field).toHaveCSS('height', '46px');
	}
	const save = form.getByRole('button', { name: 'Сохранить изменения' });
	await expect(save).toBeVisible();
	await expect(save).toHaveCSS('height', compact ? '44px' : '48px');
	const password = form.locator('#password_current');
	if (compact) {
		const toggle = form.locator('[data-profile-password-toggle]');
		await expect(toggle).toHaveText('Изменить пароль');
		await expect(password).toBeHidden();
		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect(password).toBeFocused();
	}
	await expect(password).toBeVisible();
	const viewportOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
	expect(viewportOverflow).toBeLessThanOrEqual(1);
});
