import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { waitForStablePage } from './helpers.mjs';

const productPath = '/product/microsoft-office-2024-ltsc-professional-plus/';

async function captureState(page, paperId, state, viewport) {
	await page.setViewportSize(viewport);
	await page.goto(`${productPath}?paper_stock_fixture=${state}`, { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	const cookieAccept = page.locator('#cn-accept-cookie, .cn-set-cookie[data-cookie-set="accept"]').first();
	if (await cookieAccept.isVisible().catch(() => false)) {
		await cookieAccept.click();
		await page.locator('#cookie-notice').waitFor({ state: 'hidden', timeout: 3_000 }).catch(() => {});
	}
	if (process.env.ITSOFT_WRITE_PAPER_CAPTURE !== '1') return;
	const directory = path.resolve('artifacts/redesign/parity', paperId);
	await mkdir(directory, { recursive: true });
	await page.screenshot({ path: path.join(directory, 'actual.png'), fullPage: false, animations: 'disabled' });
}

test('Paper 2.08 invalid stock notification is deterministic on desktop and mobile', async ({ page }) => {
	await captureState(page, '20TQ-0', 'invalid', { width: 1440, height: 617 });
	const widget = page.locator('[data-stock-notify-state="invalid"]');
	await expect(widget).toBeVisible();
	await expect(widget.locator('input')).toHaveValue('anna@');
	await expect(widget.locator('input')).toHaveAttribute('aria-invalid', 'true');
	await expect(widget.locator('.product-stock-notify__error')).toHaveText('Введите полный e-mail, например name@example.com.');

	await captureState(page, '20W6-0', 'invalid', { width: 390, height: 854 });
	await expect(page.locator('[data-stock-notify-state="invalid"]')).toBeVisible();
});

test('Paper 2.09 accepted stock notification is visual-only local fixture', async ({ page }) => {
	await captureState(page, '20XX-0', 'success', { width: 1440, height: 571 });
	const success = page.locator('[data-stock-notify-state="success"]');
	await expect(success).toBeVisible();
	await expect(success.locator('.product-stock-notify__success-copy strong')).toHaveText('Заявка принята');
	await expect(success).toContainText('anna@example.com');
	await expect(success).toHaveAttribute('data-paper-fixture', 'true');

	await captureState(page, '210B-0', 'success', { width: 390, height: 730 });
	await expect(page.locator('[data-stock-notify-state="success"]')).toBeVisible();
});

test('Paper 2.07 unavailable product shows neutral form without fixture success', async ({ page }) => {
	await captureState(page, '20F0-0', 'base', { width: 1440, height: 2825 });
	const widget = page.locator('[data-stock-notify-state="base"]');
	await expect(widget).toBeVisible();
	await expect(widget).toHaveAttribute('data-paper-fixture', 'true');
	await expect(widget.locator('input')).toHaveValue('');
	await expect(page.locator('.product-purchase__actions')).toBeHidden();

	await captureState(page, '20NK-0', 'base', { width: 390, height: 3410 });
	await expect(page.locator('[data-stock-notify-state="base"]')).toBeVisible();
});
