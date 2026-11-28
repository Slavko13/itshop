import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const origin = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
if (!['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
	throw new Error('Catalogue evidence uses the local WooCommerce instance.');
}

const office = '/product-category/microsoft-office/';
const windows = '/product-category/microsoft-windows/';
const search = (query) => '/?' + new URLSearchParams({ s: query, post_type: 'product' });
const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const styles = theme + 'assets/css/paper-redesign.css';
const archive = theme + 'woocommerce/partials/catalog-archive.php';
const interactions = theme + 'assets/js/catalog-page.js';
const picker = theme + 'assets/js/product-card-cart.js';
const productCard = theme + 'woocommerce/partials/product-card.php';
const searchForm = theme + 'template-parts/header/search-form.php';
const stateFindings = {
	'catalog-base': 'The original catalogue shows the current first page, with the real category tree and paged product count.',
	'sorting-options': 'The standard catalogue sort control opens the five approved options and retains the active choice.',
	'windows-category': 'This local Windows taxonomy has seven products. The Paper example illustrates three, so the grid and footer start differ.',
	'expanded-sidebar': 'The Office branch opens to its six actual child categories, including the empty Microsoft 365 page.',
	'empty-catalog-search': 'The typed query, left-aligned message, and working clear link reproduce the empty state.',
	'catalog-results': 'WooCommerce matches the same search term against the actual inventory. Titles, counts, and images can differ from the example.',
	'cart-picker': 'The selection total is hidden and the add button is disabled until a key type is selected.',
	'cart-picker-selected': 'The selected radio and total use the actual WooCommerce variation. The linked key in the local fixture costs 5,490 ₽, compared with 2,490 ₽ in Paper.',
	'item-added': 'The cart notice names the actual key and price and offers a link to the cart. The header quantity updates.',
	'quick-picker': 'The quick-buy dialog is labelled «Купить в 1 клик» and proceeds to the cart after the required key selection.',
	'quick-picker-selected': 'The real linked key keeps its price and the button takes the customer to stage one, the cart.',
	'price-sorted': 'The ascending-price option is applied to real Windows products. Data and footer position differ from the example.',
	'last-page': 'This is the actual last page of the local inventory. The count and products depend on that inventory.',
	'cart-linked-key': 'A clean local cart contains exactly one product with the selected linked key.',
	'cart-unlinked-key': 'A clean local cart contains exactly one product with the selected unlinked key.',
	'cart-simple-product': 'A simple product opens the cart without a key picker. The URL has no add-to-cart query and is safe to reload.',
	'search-error': 'The site handles an intercepted 503 for the same local request and retains the query with a retry button.',
	'open-empty-header-search': 'The empty search panel opens with focus, offers real Office and Windows links, and disables the blank submit action.',
};
const states = [
	{ ids: ['11IK-0', '11S5-0'], state: 'catalog-base', route: '/shop/', optIn: true, files: [archive, styles] },
	{ ids: ['11VS-0', '125D-0'], state: 'sorting-options', route: '/shop/', optIn: true, files: [archive, interactions, styles] },
	{ ids: ['12Z7-0'], state: 'windows-category', route: windows, files: [archive, styles] },
	{ ids: ['1UB6-0', '1UJ2-0'], state: 'expanded-sidebar', route: office, files: [archive, styles, interactions] },
	{ ids: ['1UQR-0', '1UVM-0'], state: 'empty-catalog-search', route: search('Oficee'), files: [archive, styles] },
	{ ids: ['1UYI-0', '1V40-0'], state: 'catalog-results', route: search('Windows 11'), files: [archive, styles] },
	{ ids: ['1VBN-0', '1VIU-0'], state: 'cart-picker', route: office, files: [picker, productCard, styles] },
	{ ids: ['1VMY-0', '1VU7-0'], state: 'cart-picker-selected', route: office, files: [picker, productCard, styles] },
	{ ids: ['1VYD-0', '1W57-0'], state: 'item-added', route: office, files: [picker, productCard, styles] },
	{ ids: ['1W8Y-0', '1WG8-0'], state: 'quick-picker', route: office, files: [picker, productCard, styles] },
	{ ids: ['1WKF-0', '1WRT-0'], state: 'quick-picker-selected', route: office, files: [picker, productCard, styles] },
	{ ids: ['1WWG-0', '1X2V-0'], state: 'price-sorted', route: windows + '?orderby=price', files: [archive, interactions, styles] },
	{ ids: ['1X6B-0', '1XHY-0'], state: 'last-page', route: '/shop/', files: [archive, interactions, styles] },
	{ ids: ['1XNW-0', '1Y1R-0'], state: 'cart-linked-key', route: office, files: [picker, styles] },
	{ ids: ['1XV4-0', '1Y6W-0'], state: 'cart-unlinked-key', route: office, files: [picker, styles] },
	{ ids: ['1YB2-0', '1YIA-0'], state: 'cart-simple-product', route: office, files: [theme + 'functions.php', styles] },
	{ ids: ['1Z56-0', '1ZBA-0'], state: 'search-error', route: search('Windows 11'), files: [archive, interactions, theme + 'assets/js/search-suggestions.js', styles] },
	{ ids: ['1YMD-0', '1Z9V-0'], state: 'open-empty-header-search', route: '/', files: [searchForm, theme + 'assets/js/main.js', styles] },
];
const selected = new Set(process.argv.slice(2).filter((arg) => !arg.startsWith('--')));
const before = process.argv.includes('--before');
const browser = await chromium.launch({ channel: 'chrome' });
const variantCard = '.catalog-grid .catalog-card[data-product-title*="Office 2021 Professional Plus"][data-product-variations]';
const simpleCard = '.catalog-grid .catalog-card[data-product-title*="Office 2024 LTSC Professional Plus"]:not([data-product-variations])';

async function load(page, route) {
	const response = await page.goto(new URL(route, origin).href, { waitUntil: 'domcontentloaded' });
	if (!response?.ok()) throw new Error(`${route}: HTTP ${response?.status()}`);
	const closeCookie = page.locator('#cn-close-notice');
	if (await closeCookie.isVisible()) {
		await closeCookie.click();
		await page.locator('#cookie-notice').waitFor({ state: 'hidden' });
	}
}

async function prepareState(page, state, mobile) {
	if (state === 'sorting-options') {
		await page.locator('.catalog-sort__button').click();
		await page.locator('.catalog-sort__menu').waitFor();
	}
	if (state === 'expanded-sidebar') {
		if (mobile) await page.locator('.catalog-sidebar__toggle').click();
		await page.locator('.catalog-tree__item--has-children[aria-expanded="true"] .catalog-tree__children').first().waitFor();
	}
	if (state === 'last-page') {
		const pageCount = Number(await page.locator('[data-catalog-grid]').getAttribute('data-max-pages'));
		await load(page, `/shop/page/${pageCount}/`);
	}
	if (state === 'open-empty-header-search') {
		await page.locator('.header-main__search .search__mobile-button').click();
		await page.locator('#itsoft-header-search').evaluate((input) => input.focus());
	}
	if (state === 'search-error') {
		await page.route((url) => url.searchParams.get('s') === 'Windows 11' && url.searchParams.get('post_type') === 'product',
			(route) => route.fulfill({ status: 503, body: 'Isolated local catalogue response fixture' }));
		const input = page.locator('.catalog-filters__input');
		await input.fill('Windows 11');
		await input.press('Enter');
		await page.locator('.catalog-search-error').waitFor({ state: 'visible', timeout: 8_000 });
	}
	if (state === 'cart-simple-product') {
		await Promise.all([
			page.waitForURL((url) => /\/cart\/?$/u.test(url.pathname)),
			page.locator(simpleCard).locator('.catalog-card__quick-buy').click(),
		]);
	}
	if (/^(cart-picker|quick-picker|item-added|cart-(?:un)?linked-key)/u.test(state)) {
		const buy = state.startsWith('quick') || state === 'cart-linked-key';
		await page.locator(variantCard).locator(`[data-variation-action="${buy ? 'quick' : 'cart'}"]`).click();
		const dialog = page.locator('.variation-picker__dialog');
		await dialog.waitFor();
		if (state.includes('selected') || state === 'item-added' || state.endsWith('key')) {
			const choice = buy ? 'С привязкой' : 'Без привязки';
			await dialog.getByRole('radio', { name: new RegExp('^' + choice, 'u') }).click();
			await dialog.locator('.variation-picker__total').waitFor();
		}
		if (state === 'item-added' || state === 'cart-unlinked-key') {
			await dialog.locator('.variation-picker__submit').click();
			await page.locator('.catalog-cart-notice').waitFor();
			await dialog.waitFor({ state: 'hidden' });
			if (state === 'cart-unlinked-key') {
				await Promise.all([
					page.waitForURL(/\/cart\/?$/u),
					page.locator('.catalog-cart-notice__link').click(),
				]);
			}
		}
		if (state === 'cart-linked-key') {
			await Promise.all([page.waitForURL(/\/cart\/?$/u), dialog.locator('.variation-picker__submit').click()]);
		}
		if (state.includes('picker') || state === 'item-added') {
			await page.locator('.catalog-grid__list').evaluate((grid, targetY) => {
				window.scrollTo({ top: window.scrollY + grid.getBoundingClientRect().top - targetY, behavior: 'instant' });
			}, mobile ? -338 : 176);
		}
	}
	if (/^cart-(simple-product|(?:un)?linked-key)$/u.test(state)) {
		const rows = page.locator('.woocommerce-cart-form .cart_item');
		if (await rows.count() !== 1) throw new Error('Isolated cart did not contain exactly one item.');
		if (state !== 'cart-simple-product' && !(await rows.first().innerText()).includes(state === 'cart-linked-key' ? 'С привязкой' : 'Без привязки')) {
			throw new Error('The selected key type was not preserved in the cart.');
		}
	}
}

try {
	for (const entry of states) {
		for (const id of entry.ids) {
			if (entry.optIn && !selected.size) continue;
			if (selected.size && !selected.has(id)) continue;
			const directory = join('artifacts', 'redesign', 'parity', id);
			const paper = await readFile(join(directory, 'paper.png'));
			const width = paper.readUInt32BE(16);
			const height = paper.readUInt32BE(20);
			const mobile = width < 768;
			const context = await browser.newContext({
				viewport: { width, height },
				deviceScaleFactor: 1,
				isMobile: mobile,
				hasTouch: mobile,
			});
			const page = await context.newPage();
			page.setDefaultTimeout(10_000);
			try {
				await context.route((url) => url.origin !== origin.origin, (route) => route.abort());
				await load(page, entry.route);
				await prepareState(page, entry.state, mobile);
				await page.evaluate(async () => {
					const visibleImages = [...document.images].filter((image) => {
						const rect = image.getBoundingClientRect();
						return rect.height > 0 && rect.bottom >= 0 && rect.top < innerHeight;
					});
					visibleImages.forEach((image) => { image.loading = 'eager'; });
					await Promise.race([
						Promise.all([document.fonts.ready, ...visibleImages.map((image) => image.decode().catch(() => {}))]),
						new Promise((resolve) => setTimeout(resolve, 5_000)),
					]);
				});
				const actual = join(directory, before ? 'before.png' : 'actual.png');
				const geometry = await page.evaluate(() => {
					const selectors = [
						'.header-main', '.catalog__shell', '.catalog-sidebar__header', '.catalog-sidebar__body',
						'.catalog-filters__search', '.catalog-empty:not([hidden])', '.catalog-search-error',
						'.catalog-grid__list', '.catalog-card', '.catalog-grid__pagination', '.catalog-sort__menu', '.variation-picker__dialog',
						'.variation-picker__total', '.catalog-cart-notice', '.woocommerce-cart-form',
						'.header-main__search .search__panel', '.search__categories', '.footer',
					];
					return {
						viewport: [innerWidth, innerHeight],
						documentHeight: document.documentElement.scrollHeight,
						horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
						scrollY,
						frames: Object.fromEntries(selectors.map((selector) => {
							const box = document.querySelector(selector)?.getBoundingClientRect();
							return [selector, box?.width ? box.toJSON() : null];
						})),
					};
				});
				await page.screenshot({ path: actual, animations: 'disabled' });
				await writeFile(join(directory, before ? 'before-layout.json' : 'actual-layout.json'), `${JSON.stringify(geometry, null, 2)}\n`);
				if (!before) {
					const comment = /picker|cart-|added/u.test(entry.state)
						? 'Maria’s follow-up defines the cart as stage one, with the ability to add or remove items.'
						: entry.state === 'expanded-sidebar'
							? 'Maria asked for a sidebar filter. The approved expanded Office artboard defines its layout.'
						: 'Compared with the current canonical Paper export. WooCommerce data remains authoritative.';
					execFileSync(process.execPath, [
						'scripts/create-visual-parity.mjs',
						'--paper', join(directory, 'paper.png'), '--actual', actual, '--output', directory,
						'--paper-id', id, '--url', page.url(), '--state', entry.state,
						'--review', 'Compared at the exact Paper viewport. Dynamic product lists and the shared footer may differ.',
						'--comment', comment,
						'--finding', stateFindings[entry.state],
						...entry.files.flatMap((file) => ['--changed-file', file]),
					], { stdio: 'inherit' });
				}
				console.log(`${id} ${width}×${height} ${entry.state} ${page.url()}`);
			} catch (error) {
				console.error(`${id}: ${error.message}`);
				process.exitCode = 1;
			} finally {
				await context.close();
			}
		}
	}
} finally {
	await browser.close();
}
