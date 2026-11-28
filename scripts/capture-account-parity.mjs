import { chromium } from '@playwright/test';
import { access, copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const origin = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
if (!['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
	throw new Error('The Paper account fixtures may only be used against localhost.');
}
const source = process.env.ITSOFT_PAPER_EXPORTS || 'J:\\downloads';
const account = '/my-account/';
const lost = account + 'lost-password/';
const boards = [
	{ family: '4.01', state: 'login', ids: ['16LN-0', '16PX-0'], path: account },
	{ family: '4.02', state: 'register', ids: ['16SJ-0', '16VV-0'], path: account },
	{ family: '4.03', state: 'request', ids: ['16YF-0', '171Z-0'], path: lost },
	{ family: '4.04', state: 'sent', ids: ['174F-0', '177W-0'], path: lost + '?reset-link-sent=true' },
	{ family: '4.05', state: 'new-password', ids: ['17A9-0', '17DX-0'], path: process.env.ITSOFT_RECOVERY_URL },
	{ family: '4.06', state: 'success', ids: ['17GH-0', '17JV-0'], path: account + '?password-reset=true' },
	{ family: '4.07', state: 'invalid', ids: ['17N9-0', '17QO-0'], path: lost + '?show-reset-form=true' },
	{ family: '4.08', state: 'dashboard', ids: ['17U3-0', '17Z9-0'], path: account, authenticated: true, selector: '.account-dashboard' },
	{ family: '4.09', state: 'orders', ids: ['1826-0', '186V-0'], path: account + 'orders/', authenticated: true, selector: '.account-orders-panel' },
	{ family: '4.10', state: 'empty-orders', ids: ['189C-0', '18DI-0'], path: account + 'orders/', authenticated: true, emptyAccount: true, selector: '.account-data-empty--orders' },
	{ family: '4.11', state: 'order-detail', ids: ['18FX-0', '18KH-0'], path: /^\d+$/.test(process.env.ITSOFT_ISSUED_ORDER_ID || '') ? account + 'view-order/' + process.env.ITSOFT_ISSUED_ORDER_ID + '/' : null, authenticated: true, selector: '.account-order-detail' },
	{ family: '4.12', state: 'license-revealed', ids: ['18NA-0', '18RL-0'], path: account + 'licenses/', authenticated: true, selector: '.account-license-panel' },
	{ family: '4.13', state: 'license-copied', ids: ['18U5-0', '18YJ-0'], path: account + 'licenses/', authenticated: true, selector: '.account-license-panel' },
	{ family: '4.15', state: 'profile', ids: ['199I-0', '19FY-0'], path: account + 'edit-account/', authenticated: true, emptyAccount: true, selector: '.account-profile-form' },
];

const selected = new Set(process.argv.slice(2));
const exportNames = await readdir(source);
const browser = await chromium.launch({ channel: 'chrome' });
try {
	for (const board of boards) {
		for (const [index, paperId] of board.ids.entries()) {
			if (selected.size && !selected.has(paperId)) continue;
			if (!board.path) {
				const variable = board.authenticated ? 'ITSOFT_ISSUED_ORDER_ID' : 'ITSOFT_RECOVERY_URL';
				console.log(`Skipping ${paperId}, provide ${variable} from the local fixture.`);
				continue;
			}
			const useEmptyAccount = board.emptyAccount || (board.state === 'dashboard' && process.env.ITSOFT_EMPTY_ACCOUNT_PASSWORD);
			const password = useEmptyAccount ? process.env.ITSOFT_EMPTY_ACCOUNT_PASSWORD : process.env.ITSOFT_ACCOUNT_PASSWORD;
			if (board.authenticated && !password) {
				console.log(`Skipping ${paperId}, provide the local account fixture credentials.`);
				continue;
			}
			const url = new URL(board.path, origin);
			if (url.origin !== origin.origin) throw new Error('Recovery URL must match the localhost origin.');
			const width = index === 0 ? 1440 : 390;
			const directory = resolve('artifacts', 'redesign', 'parity', paperId);
			const paperPath = join(directory, 'paper.png');
			await mkdir(directory, { recursive: true });
			if (!(await access(paperPath).then(() => true, () => false))) {
				const filename = exportNames.find(name => name.startsWith(`${board.family} ·`) && name.endsWith(` · ${width}.png`));
				if (!filename) throw new Error(`Missing export for ${board.family} at width ${width}.`);
				await copyFile(join(source, filename), paperPath);
			}
			const pngHeader = await readFile(paperPath);
			const height = pngHeader.readUInt32BE(20);
			if (pngHeader.readUInt32BE(16) !== width) throw new Error(`Wrong export width for ${paperId}.`);
			const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width === 390, hasTouch: width === 390 });
			try {
				const page = await context.newPage();
				if (board.authenticated) {
					await page.goto(new URL(account, origin).href, { waitUntil: 'load' });
					await page.locator('#username').fill(useEmptyAccount ? 'itsoft-paper-account-empty' : process.env.ITSOFT_ACCOUNT_USER || 'itsoft-paper-account-owner');
					await page.locator('#password').fill(password);
					await page.locator('button[name="login"]').click();
					await page.locator('.account-page--customer').waitFor();
				}
				await page.goto(url.href, { waitUntil: 'load' });
				if (board.state === 'register') {
					await page.locator('[data-auth-panel="login"] [data-auth-tab="register"]').click();
				}
				const visibleState = ['login', 'register'].includes(board.state) ? `[data-auth-panel="${board.state}"].is-active` : `[data-recovery-state="${board.state}"]`;
				await page.locator(board.selector || visibleState).waitFor({ state: 'visible' });
				const closeCookie = page.locator('#cn-close-notice');
				if (await closeCookie.isVisible()) await closeCookie.click();
				if (board.state.startsWith('license-')) {
					const control = page.locator('[data-account-license-control]').first();
					const reveal = control.locator('[data-account-license-action]');
					await reveal.click();
					await page.locator('[data-account-license-control][data-state="revealed"]').first().waitFor();
					if (board.state === 'license-copied') {
						await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
							configurable: true, value: { writeText: async text => { window.paperCopiedFixtureKey = text; } },
						}));
						await reveal.click();
						await control.locator('[data-account-license-copied]').waitFor();
						const copied = await control.locator('[data-account-license-value]').textContent();
						if (!copied || copied !== await page.evaluate(() => window.paperCopiedFixtureKey)) {
							throw new Error('The fixture key was not passed to the clipboard provider.');
						}
					}
					await page.evaluate(() => window.scrollTo(0, 0));
				}
				await page.evaluate(() => document.fonts.ready);
				await page.mouse.move(0, 0);
				const layout = await page.evaluate(() => {
					const names = [
						'.header-main', '.account-page', '.account-page__breadcrumbs', '.account-page__header',
						'.account-auth', '.account-auth__aside', '.account-auth__panel.is-active',
						'.account-recovery__card', '.account-recovery__tip', '.footer',
						'.account-navigation', '.account-navigation__profile-back', '.account-license-panel',
						'.account-license-entry__product', '.account-license-entry__image',
						'.account-license-entry__control', '.account-license-entry__control code',
						'.account-license-entry__actions', '.account-license-entry__copied',
						'.account-form-card', '.account-form-card__header', '.account-form-grid',
						'.account-form-grid label', '#account_first_name', '.account-form-card--security',
						'.account-profile-form__footer', '[name="save_account_details"]',
						'.account-profile-form__password-toggle',
					];
					return Object.fromEntries(names.map(name => {
						const el = document.querySelector(name);
						return [name, el?.getBoundingClientRect().toJSON() || null];
					}));
				});
				const actualPath = join(directory, 'actual.png');
				await page.screenshot({ path: actualPath, animations: 'disabled' });
				const beforePath = join(directory, 'before.png');
				if (!(await access(beforePath).then(() => true, () => false))) await copyFile(actualPath, beforePath);
				await writeFile(join(directory, 'layout.json'), JSON.stringify(layout, null, 2) + '\n');
				console.log(`${paperId}: ${board.state} ${width}×${height}`);
			} finally {
				await context.close();
			}
		}
	}
} finally {
	await browser.close();
}
