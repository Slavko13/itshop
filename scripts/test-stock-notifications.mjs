import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium, devices, expect } from '@playwright/test';

const marker = `stockqa-${randomBytes(6).toString('hex')}`;
const recipient = `${marker}@example.test`;
const mailpit = 'http://127.0.0.1:8025';

function runFixture(mode, ...args) {
	return execFileSync('docker', ['compose', 'exec', '-T', 'wordpress', 'wp', 'eval-file', '/workspace/scripts/test-stock-notifications.php', mode, marker, ...args.map(String), '--allow-root'], {
		encoding: 'utf8', timeout: 120_000,
	}).trim();
}

async function messages() {
	const response = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${recipient}`)}`);
	expect(response.ok).toBe(true);
	return (await response.json()).messages.filter(message => message.To.some(address => address.Address === recipient));
}

let browser;
try {
	await messages();
	const fixture = JSON.parse(runFixture('setup').split(/\r?\n/).at(-1));
	for (const url of [fixture.simpleUrl, fixture.parentUrl]) {
		expect(['localhost', '127.0.0.1', '[::1]']).toContain(new URL(url).hostname);
	}
	browser = await chromium.launch({ channel: 'chrome' });
	const context = await browser.newContext({ ...devices['Desktop Chrome'], viewport: { width: 1440, height: 920 } });
	await context.route('**/*', route => {
		const host = new URL(route.request().url()).hostname;
		return ['localhost', '127.0.0.1', '[::1]'].includes(host) ? route.continue() : route.abort();
	});
	await context.addCookies([{ name: 'cookie_notice_accepted', value: 'false', url: fixture.simpleUrl }]);
	const page = await context.newPage();
	const widget = page.locator('.product-stock-notify');
	const form = widget.locator('form');
	const email = form.locator('input[type="email"]');
	const token = form.locator('[name="itsoft_stock_nonce"]');
	const submit = form.getByRole('button', { name: 'Сообщить о поступлении' });

	await page.goto(fixture.simpleUrl);
	await expect(widget).toHaveAttribute('data-stock-notify-state', 'base');
	const rejected = await context.request.post(fixture.simpleUrl, { form: {
		itsoft_stock_request: '1', itsoft_stock_nonce: 'fake', stock_notify_email: recipient,
	} });
	expect(await rejected.text()).toContain('data-stock-notify-state="failure"');
	const crossSite = await context.request.post(fixture.simpleUrl, { headers: { 'Sec-Fetch-Site': 'cross-site' }, form: {
		itsoft_stock_request: '1', itsoft_stock_nonce: await token.inputValue(), stock_notify_email: recipient,
	} });
	expect(await crossSite.text()).toContain('data-stock-notify-state="failure"');

	await email.fill('anna@');
	await submit.click();
	await expect(widget).toHaveAttribute('data-stock-notify-state', 'invalid');
	await expect(email).toHaveValue('anna@');
	await expect(email).toHaveAttribute('aria-invalid', 'true');

	await token.evaluate(input => { input.value = 'stale-cached-nonce'; });
	await email.fill(recipient);
	await submit.click();
	await expect(widget).toHaveAttribute('data-stock-notify-state', 'success');
	await expect(widget).toContainText(recipient);
	await page.goto(fixture.simpleUrl);
	await expect(widget).toHaveAttribute('data-stock-notify-state', 'base');
	await expect(email).toHaveValue('');
	await email.fill(recipient.toUpperCase());
	await submit.click();
	await expect(widget).toHaveAttribute('data-stock-notify-state', 'success');

	await page.goto(fixture.parentUrl);
	const variation = form.locator('select[name="stock_notify_variation"]');
	await expect(page.locator('.product-stock')).toHaveText('В наличии');
	await expect(widget).toBeVisible();
	await page.locator(`.options__item[data-variation-id="${fixture.available}"]`).click();
	await expect(page.locator('.product-purchase__actions').getByRole('button', { name: 'В корзину' })).toBeEnabled();
	await expect(variation.locator('option')).toHaveCount(2);
	await expect(variation.locator(`option[value="${fixture.missing}"]`)).toHaveCount(1);
	for (const id of [fixture.available, fixture.withoutPrice, fixture.simple]) {
		const ineligible = await context.request.post(fixture.parentUrl, { form: {
			itsoft_stock_request: '1', itsoft_stock_nonce: await token.inputValue(), stock_notify_email: recipient, stock_notify_variation: String(id),
		} });
		expect(await ineligible.text()).toContain('data-stock-notify-state="failure"');
	}
	await variation.selectOption(String(fixture.missing));
	await email.fill(`${marker}-variant@example.test`);
	await submit.click();
	await expect(widget).toHaveAttribute('data-stock-notify-state', 'success');
	console.log(runFixture('deliver', fixture.missing, fixture.available));

	await expect.poll(messages).toHaveLength(1);
	const [message] = await messages();
	const detail = await fetch(`${mailpit}/api/v1/message/${encodeURIComponent(message.ID)}`);
	expect(detail.ok).toBe(true);
	expect((await detail.json()).Text).toContain(fixture.simpleUrl);
	console.log('Verified local guest signup, fresh nonce, store failure, deduplication, correct variant, scheduled retry and exactly one message in Mailpit.');
} finally {
	await browser?.close();
	runFixture('cleanup');
	const ids = (await messages()).map(message => message.ID);
	if (ids.length) {
		const response = await fetch(`${mailpit}/api/v1/messages`, {
			method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ IDs: ids }),
		});
		expect(response.ok).toBe(true);
		await expect.poll(messages).toHaveLength(0);
	}
}
