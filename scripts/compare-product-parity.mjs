import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const styles = theme + 'assets/css/paper-redesign.css';
const purchase = [
	theme + 'woocommerce/content-single-product.php',
	theme + 'woocommerce/partials/product-variation-options.php',
	theme + 'assets/js/product-page.js',
];
const related = [
	theme + 'woocommerce/partials/product-upsells.php',
	theme + 'woocommerce/partials/product-card.php',
];
const reviews = [
	theme + 'inc/woocommerce/product-reviews.php',
	theme + 'woocommerce/partials/product-reviews.php',
	'scripts/setup-paper-review-fixture.php',
	'scripts/cleanup-paper-review-fixture.php',
];
const stock = [
	theme + 'woocommerce/content-single-product.php',
	theme + 'woocommerce/single-product/back-in-stock-form.php',
	'tests/e2e/redesign/product-stock-parity.spec.mjs',
];
const simple = '/product/microsoft-office-2024-ltsc-professional-plus/';
const variable = '/product/microsoft-office-2021-professional-plus/';
const states = [
	[['1394-0', '13KB-0'], simple, 'five-reviews', [...purchase, ...related, ...reviews]],
	[['13PB-0', '13XJ-0'], simple, 'no-reviews', [...purchase, ...related]],
	[['142J-0', '144H-0'], variable, 'no-variation-selected', [...purchase, ...related]],
	[['1465-0', '1483-0'], variable, 'unlinked-key-selected', [...purchase, ...related]],
	[['1ZX0-0', '200D-0'], simple, 'five-of-eight-reviews', reviews],
	[['203Q-0', '209H-0'], simple, 'all-eight-reviews', reviews],
	[['20F0-0', '20NK-0'], simple, 'stock-unavailable', stock, 'base'],
	[['20TQ-0', '20W6-0'], simple, 'stock-invalid', stock, 'invalid'],
	[['20XX-0', '210B-0'], simple, 'stock-success', stock, 'success'],
];
const selectedIds = new Set(process.argv.slice(2));

for (const [ids, route, state, files, stockFixture] of states) {
	for (const id of ids) {
		if (selectedIds.size && !selectedIds.has(id)) continue;
		if (stockFixture && !selectedIds.has(id)) continue;
		const output = join('artifacts', 'redesign', 'parity', id);
		const fragment = ['five-of-eight-reviews', 'all-eight-reviews'].includes(state);
		const url = new URL(route, process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
		const findings = [
			'Live product copy, specifications, FAQ, linked downloads and WooCommerce recommendations can differ from the static example.',
		];
		if (fragment) {
			findings[0] = 'The local review fragment uses the Paper names, review text and ratings. The page-level purchase bar is hidden only for this fragment capture.';
		}
		if (stockFixture) {
			url.searchParams.set('paper_stock_fixture', stockFixture);
			findings.push('The local fixture renders the stock notification visual state without recording or sending a subscription.');
		}
		execFileSync(process.execPath, [
			'scripts/create-visual-parity.mjs',
			'--paper', join(output, 'paper.png'),
			'--actual', join(output, 'actual.png'),
			'--output', output,
			'--paper-id', id,
			'--url', url.href,
			'--state', state,
			'--review', 'Compared after code changes. Review the remaining visible differences in the overlay.',
			'--comment', 'Compared with the Paper artboard export at the same viewport width.',
			...findings.flatMap((finding) => ['--finding', finding]),
			...[styles, ...files].flatMap((file) => ['--changed-file', file]),
		], { stdio: 'inherit' });
		console.log(`Compared ${id}`);
	}
}
