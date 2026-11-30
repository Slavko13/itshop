import { chromium, expect } from '@playwright/test';
import { access, copyFile, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const base = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw new Error('Purchase state comparisons use the local storefront.');
const input = process.env.ITSOFT_PAPER_PURCHASE_HTML;
if (!input) throw new Error('Provide the local data file from render-paper-purchase-states.php.');
const data = JSON.parse((await readFile(input, 'utf8')).replace(/^\uFEFF/u, ''));
const fixtureUrl = new URL(data.fixtureUrl);
if (fixtureUrl.origin !== base.origin) throw new Error('The fixture belongs to a different origin.');

const cases = {
	waiting: ['15WB-0', '160N-0'], failed: ['164D-0', '168P-0'],
	paid: ['16CF-0', '16GR-0'], email: ['16KJ-0', '16L3-0'],
};
const headings = {
	waiting: 'Ожидаем подтверждение оплаты', failed: 'Оплата не прошла', paid: 'Заказ оплачен',
};
const selected = new Set(process.argv.slice(2));
const browser = await chromium.launch({ channel: 'chrome' });
try {
	for (const [state, ids] of Object.entries(cases)) {
		for (const id of ids) {
			if (selected.size && !selected.has(id)) continue;
			const directory = resolve('artifacts', 'redesign', 'parity', id);
			const png = await readFile(join(directory, 'paper.png'));
			const width = png.readUInt32BE(16);
			const height = png.readUInt32BE(20);
			const context = await browser.newContext({
				viewport: { width, height }, deviceScaleFactor: 1, isMobile: width === 390, hasTouch: width === 390,
			});
			try {
				const page = await context.newPage();
				if (state === 'email') {
					const preview = new URL('/paper-local-email-qa/', base);
					await page.route(preview.href, route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: data.email }));
					await page.goto(preview.href);
					await expect(page.getByText('DEMO-OFFICE-2024')).toBeVisible();
					await expect(page.getByText('Демонстрационный ключ')).toBeVisible();
					await expect(page.getByText('Ваш ключ для Office 2024')).toBeVisible();
					const logo = page.getByRole('img', { name: 'Айтисофт' });
					await expect(logo).toHaveAttribute('src', /\/paper\/wordmark-email\.png$/u);
					await expect(logo).toHaveCSS('height', width === 390 ? '25px' : '35px');
					const [logoBounds, recipientBounds] = await Promise.all([
						logo.boundingBox(), page.getByText(/^Кому:/u).boundingBox(),
					]);
					expect(recipientBounds.y).toBeCloseTo(logoBounds.y + logoBounds.height, 0);
					await expect(page.getByText(/^Кому:/u)).toHaveCSS('padding-top', '22px');
					await expect(page.getByRole('link', { name: 'Скопировать ключ' })).toHaveAttribute('href', /\/checkout\/order-received\//u);
				} else {
					await page.goto(fixtureUrl.href);
					const body = page.locator('.checkout-page--complete .checkout-page__content .woocommerce');
					await expect(body).toBeVisible();
					await body.evaluate((element, html) => { element.innerHTML = html; }, data[state]);
					await expect(body.getByRole('heading', { name: headings[state] })).toBeVisible();
					if (state === 'failed') await expect(body.getByRole('link', { name: /Повторить оплату/u })).toHaveAttribute('href', /\/order-pay\//u);
					if (state === 'waiting') await expect(body.getByRole('link', { name: /Обновить статус/u })).toHaveAttribute('href', /\/order-received\//u);
					if (width === 390) await expect(page.locator('.header-main__user .user-nav__cart')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
					const notice = page.locator('#cn-close-notice');
					if (await notice.isVisible()) await notice.click();
					if (state === 'paid') {
						const preview = body.locator('.paper-order-result__email-preview');
						await preview.locator('summary').press('Enter');
						await expect(preview.locator('.paper-order-result__email-preview-card')).toBeVisible();
						await preview.locator('summary').press('Enter');
						await expect(preview.locator('.paper-order-result__email-preview-card')).toBeHidden();
						await page.evaluate(() => {
							document.activeElement?.blur();
							window.scrollTo(0, 0);
						});
					}
				}
				await page.evaluate(async () => {
					await document.fonts.ready;
					await Promise.race([
						Promise.all([...document.images].map(img => img.decode().catch(() => {}))),
						new Promise(done => setTimeout(done, 3000)),
					]);
				});
				if (state !== 'email') {
					const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
					expect(overflow).toBeLessThanOrEqual(1);
					await expect(page.locator('.cart-steps')).toHaveCSS('height', '24px');
				}
				const screenshot = join(directory, 'actual.png');
				await page.screenshot({ path: screenshot, animations: 'disabled' });
				const before = join(directory, 'before.png');
				if (!await access(before).then(() => true, () => false)) await copyFile(screenshot, before);
				if (state !== 'email') {
					const layout = await page.evaluate(() => Object.fromEntries([
						'.header-main', '.checkout-page__receipt-breadcrumbs', '.cart-page__heading',
						'.cart-steps', '.paper-order-result__card', '.paper-order-result__summary',
						'.paper-order-result__item', '.paper-order-result__total-row',
						'.paper-order-result__total', '.footer',
					].map(selector => [selector, document.querySelector(selector)?.getBoundingClientRect().toJSON() ?? null])));
					await writeFile(join(directory, 'layout.json'), JSON.stringify(layout, null, 2) + '\n');
				}
				console.log(`${id}: ${state} ${width}×${height}`);
			} finally {
				await context.close();
			}
		}
	}
} finally {
	await browser.close();
}
