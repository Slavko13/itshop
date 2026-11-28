import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import nodePath from 'node:path';
import { artifactName, horizontalOverflow, waitForStablePage } from './helpers.mjs';

const routes = [
	'/', '/shop/', '/product-category/microsoft-office/',
	'/product/microsoft-office-2024-ltsc-professional-plus/', '/cart/', '/checkout/',
	'/my-account/', '/articles/', '/reviews/', '/faq/', '/download/',
	'/distribution/', '/?s=windows', '/?s=definitely-no-results-paper-audit', '/definitely-not-found-paper-audit/',
	'/?s=windows&post_type=product', '/?s=paper-no-such-license-92841&post_type=product',
	'/how-to-buy/', '/obmen-i-vozvrat/', '/privacy/', '/offer/', '/terms/',
	'/category/stati/', '/author/local-user-1/', '/my-account/lost-password/', '/product-tag/word/',
	'/product/windows-11-pro-professionalnaya/',
];

for (const path of routes) {
	test(`visual evidence ${path}`, async ({ page }, testInfo) => {
		const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
		if (path.includes('definitely-not-found')) {
			expect(response?.status()).toBe(404);
		} else {
			expect(response?.status()).toBeLessThan(400);
		}
		await waitForStablePage(page);
		const cookieConsent = page.locator('#cn-accept-cookie');
		if (await cookieConsent.isVisible().catch(() => false)) {
			await cookieConsent.click();
			await expect(page.locator('#cookie-notice')).toBeHidden();
		}
		expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
		await page.evaluate(async () => {
			for (let y = 0; y < document.documentElement.scrollHeight; y += Math.max(500, window.innerHeight * .8)) {
				window.scrollTo(0, y);
				await new Promise((resolve) => setTimeout(resolve, 25));
			}
			window.scrollTo(0, 0);
		});
		await waitForStablePage(page);
		await page.evaluate(async () => {
			const images = Promise.all([...document.images].map((image) => image.complete
				? Promise.resolve()
				: new Promise((resolve) => {
					image.addEventListener('load', resolve, { once: true });
					image.addEventListener('error', resolve, { once: true });
				})));
			await Promise.race([images, new Promise((resolve) => setTimeout(resolve, 4_000))]);
		});
		const directory = nodePath.resolve('artifacts/redesign/current', testInfo.project.name);
		await mkdir(directory, { recursive: true });
		const artifact = artifactName(new URL(path, 'http://localhost'));
		const screenshotPath = nodePath.join(directory, `${artifact}.png`);
		const buffer = await page.screenshot({ path: screenshotPath, fullPage: true, animations: 'disabled' });
		await writeFile(nodePath.join(directory, `${artifact}.json`), `${JSON.stringify({
			generatedAt: new Date().toISOString(),
			project: testInfo.project.name,
			requestedPath: path,
			finalUrl: page.url(),
			status: response?.status(),
			screenshot: nodePath.basename(screenshotPath),
		}, null, 2)}\n`);
		await testInfo.attach(`${artifact}-${testInfo.project.name}`, {
			body: buffer,
			contentType: 'image/png',
		});
	});
}
