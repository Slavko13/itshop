import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { baseURL, horizontalOverflow, waitForStablePage } from './helpers.mjs';

const consentText = 'Согласен с условиями обработки данных';
const registration = (page) => page.locator('[data-auth-panel="register"] form');

async function openRegistration(page) {
	await page.goto('/my-account/#register');
	const closeCookies = page.locator('#cn-close-notice');
	if (await closeCookies.isVisible()) await closeCookies.click();
	await expect(registration(page)).toBeVisible();
}

test('Paper 4.02 registration has aligned fields, consent and one action', async ({ page }, testInfo) => {
	await openRegistration(page);
	await waitForStablePage(page);
	const form = registration(page);
	const email = form.locator('#reg_email');
	const password = form.locator('#reg_password');
	const consent = form.getByRole('checkbox', { name: consentText });
	const submit = form.getByRole('button', { name: 'Зарегистрироваться' });

	await expect(email).toHaveAttribute('autocomplete', 'email');
	await expect(password).toHaveAttribute('autocomplete', 'new-password');
	await expect(password).toHaveAttribute('type', 'password');
	await expect(consent).not.toBeChecked();
	await expect(form.getByText(/ссылку для создания пароля/u)).toHaveCount(0);
	const policy = form.getByRole('link', { name: 'условиями обработки данных' });
	const policyUrl = new URL(await policy.getAttribute('href'), page.url());
	expect(policyUrl.origin).toBe(new URL(page.url()).origin);
	const response = await page.request.get(policyUrl.href);
	expect(response.ok()).toBe(true);
	expect(await response.text()).toMatch(/<h1[^>]*>\s*Политика конфиденциальности\s*<\/h1>/u);

	const width = page.viewportSize().width;
	for (const field of [email, password]) {
		await expect(field).toHaveAttribute('required', '');
		await expect(field).toHaveCSS('height', '46px');
		await expect(field).toHaveCSS('border-radius', '8px');
		expect((await field.boundingBox()).x).toBeCloseTo((await submit.boundingBox()).x, 0);
		expect((await field.boundingBox()).width).toBeCloseTo((await submit.boundingBox()).width, 0);
	}
	await expect(consent).toHaveAttribute('required', '');
	await expect(consent).toHaveCSS('height', '17px');
	await expect(consent).toHaveCSS('width', '17px');
	await expect(submit).toHaveCSS('height', width <= 767 ? '44px' : '48px');
	await expect(submit).toHaveCSS('border-radius', '8px');
	const consentRow = await form.locator('.account-form__consent').boundingBox();
	expect((await submit.boundingBox()).y - consentRow.y - consentRow.height).toBeCloseTo(width <= 767 ? 13 : 16, 0);
	expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);

	await testInfo.attach(`registration-${width}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('local registration validates both fields and signs in with the chosen password', async ({ page, baseURL: origin }) => {
	const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin || baseURL).hostname);
	test.skip(!local || process.env.ITSOFT_TEST_LOCAL_REGISTRATION !== '1', 'Requires the isolated local Docker WordPress with Mailpit.');

	const email = `codex-registration-${randomUUID()}@example.test`;
	const password = `Local4.02!${randomUUID()}`;
	const findCustomer = `$user = get_user_by( 'email', '${email}' );`;
	const runWordPress = (code) => execFileSync('docker', ['compose', 'exec', '-T', 'wordpress', 'wp', 'eval', code, '--allow-root'], {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe'],
		timeout: 20_000,
	});
	runWordPress(`if ( 'local' !== wp_get_environment_type() || ! ITSOFT_EXTERNAL_INTEGRATIONS_DISABLED || ITSOFT_PAYMENT_INTEGRATIONS_ENABLED ) { WP_CLI::error( 'Isolated WordPress required' ); }`);

	try {
		await openRegistration(page);
		const form = registration(page);
		const registrationData = {
			email,
			register: 'Регистрация',
			'woocommerce-register-nonce': await form.locator('[name="woocommerce-register-nonce"]').inputValue(),
		};
		for (const [fields, error] of [
			[{ password }, 'Подтвердите согласие с условиями обработки данных.'],
			[{ itsoft_registration_consent: '1' }, 'Введите пароль для регистрации.'],
		]) {
			const rejected = await page.request.post('/my-account/', { form: { ...registrationData, ...fields } });
			expect(rejected.ok()).toBe(true);
			expect(await rejected.text()).toContain(error);
			runWordPress(`${findCustomer} if ( $user ) { WP_CLI::error( 'Invalid registration created a customer' ); }`);
		}

		await form.locator('#reg_email').fill(email);
		await form.locator('#reg_password').fill(password);
		await form.getByRole('checkbox', { name: consentText }).check();
		await form.getByRole('button', { name: 'Зарегистрироваться' }).click();
		await expect(page.locator('.account-page--customer')).toBeVisible({ timeout: 25_000 });
		await expect(page.locator('.account-password-notice')).toHaveCount(0);

		await page.context().clearCookies();
		await page.goto('/my-account/');
		const closeCookies = page.locator('#cn-close-notice');
		if (await closeCookies.isVisible()) await closeCookies.click();
		await page.locator('#username').fill(email);
		await page.locator('#password').fill(password);
		await page.locator('button[name="login"]').click();
		await expect(page.locator('.account-page--customer')).toBeVisible({ timeout: 25_000 });
	} finally {
		runWordPress(`${findCustomer} if ( $user ) { require_once ABSPATH . 'wp-admin/includes/user.php'; wp_delete_user( $user->ID ); } if ( get_user_by( 'email', '${email}' ) ) { WP_CLI::error( 'Temporary customer cleanup failed' ); }`);
	}
});
