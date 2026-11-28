import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const changes = [
	'inc/woocommerce/catalog-template.php',
	'woocommerce/partials/catalog-archive.php',
	'woocommerce/content-product-card.php',
	'woocommerce/partials/product-card.php',
	'assets/css/paper-redesign.css',
].map((path) => theme + path);
const states = [
	{
		ids: ['129L-0', '12HE-0'], state: 'office-macos-category',
		path: '/product-category/microsoft-office/office-dlya-macos/',
		findings: ['Uses the compact category header with catalog and parent breadcrumbs, shows the complete product covers, preserves both purchase actions, and derives compatibility captions from the WooCommerce attribute.'],
		remaining: ['Real discount prices are present on two desktop cards, while the static example omits them. Shared shell and footer details still differ from this export.'],
	},
	{
		ids: ['12LQ-0', '12Q6-0'], state: 'microsoft-365-empty-category',
		path: '/product-category/microsoft-office/microsoft-365/',
		findings: ['Shows Microsoft 365 as the active child of Microsoft Office, renders the full-width category search field and physically aligns the compact empty-state panel and Office link to the export.'],
		remaining: ['Shared shell, sidebar icon artwork, and footer details still differ from this export.'],
	},
	{
		ids: ['12UM-0'], state: 'microsoft-windows-category',
		path: '/product-category/microsoft-windows/',
		findings: ['Matches the position of the heading, sidebar, search, sort controls and first card row. Keeps the real Windows archives and all purchasable products.'],
		remaining: ['Paper shows three example products. Local WooCommerce exposes seven purchasable products with different ordering, card titles and discount prices. The extra row moves the footer outside the native comparison frame. The full-page local capture documents that difference.', 'The mobile Paper export 12Z7-0 was unavailable for direct comparison.'],
	},
	{
		ids: ['132C-0', '135Q-0'], state: 'sql-server-empty-category',
		path: '/product-category/microsoft-sql-server/',
		findings: ['Shows the real SQL Server route selected in the category tree, aligns the empty-state panel with the full-width search field, and retains the working catalog link.'],
		remaining: ['Shared shell, sidebar icon artwork, and footer details still differ from this export.'],
	},
];

const selected = new Set(process.argv.slice(2));
const origin = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
for (const entry of states) {
	for (const id of entry.ids) {
		if (selected.size && !selected.has(id)) continue;
		const dir = join('artifacts', 'redesign', 'parity', id);
		const baselineDir = join(dir, 'baseline');
		const compare = (output, actual) => execFileSync(process.execPath, [
			'scripts/create-visual-parity.mjs',
			'--paper', join(dir, 'paper.png'),
			'--actual', join(dir, actual),
			'--output', output,
			'--paper-id', id,
			'--url', new URL(entry.path, origin).href,
			'--state', entry.state,
			'--comment', 'The saved original Paper export was used. Separate reviewer comments could not be re-opened while Paper Desktop was disconnected.',
			...entry.findings.flatMap((finding) => ['--finding', finding]),
			...changes.flatMap((file) => ['--changed-file', file]),
		], { stdio: 'inherit' });

		compare(baselineDir, 'before.png');
		compare(dir, 'actual.png');
		const resultPath = join(dir, 'result.json');
		const result = JSON.parse(await readFile(resultPath, 'utf8'));
		const before = JSON.parse(await readFile(join(baselineDir, 'result.json'), 'utf8'));
		const layout = JSON.parse(await readFile(join(dir, 'actual-layout.json'), 'utf8'));
		const beforeLayout = JSON.parse(await readFile(join(dir, 'before-layout.json'), 'utf8'));
		Object.assign(result, {
			status: 'compared-with-remaining-differences',
			remaining: entry.remaining,
			baselineMetrics: before.metrics,
			cardCount: layout.cardCount,
			documentHeight: layout.documentHeight,
			footerY: layout.elements['.footer'].y,
			baselineFooterY: beforeLayout.elements['.footer'].y,
		});
		await writeFile(resultPath, `${JSON.stringify(result, null, 2)}\n`);
		console.log(`${id}: ${before.metrics.differentPercentOverThreshold}% → ${result.metrics.differentPercentOverThreshold}% diff, footer ${result.baselineFooterY} → ${result.footerY}px`);
	}
}
