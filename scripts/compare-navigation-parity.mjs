import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const searchPlugin = 'www/itsoft.store/wp-content/plugins/itsoft-license-fulfillment/includes/class-search.php';
const css = theme + 'assets/css/paper-redesign.css';
const main = theme + 'assets/js/main.js';
const catalog = theme + 'template-parts/header/catalog-nav.php';
const origin = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const states = [
	{
		ids: ['1CH6-0', '1CK2-0'], state: 'catalog', path: '/',
		files: [catalog, main, css, theme + 'template-parts/header/mobile-nav.php', theme + 'template-parts/brand-logo.php'],
		findings: ['Moved the desktop backdrop below the menu and aligned the 272×480 popup.', 'Restored the mobile menu card, close control, SQL Server archive and full-catalog action.', 'Desktop reference contains a different Home hero composition under the backdrop.'],
	},
	{
		ids: ['1CM0-0', '1COW-0'], state: 'catalog-office-branch', path: '/',
		files: [catalog, main, css],
		findings: ['Aligned the Office branch to the desktop two-column panel and the mobile standalone card.', 'Included the existing Microsoft 365 term and corrected macOS spelling.', 'Desktop reference contains a different Home hero composition under the backdrop.'],
	},
	{
		ids: ['1CQW-0', '1CTS-0'], state: 'catalog-windows-branch', path: '/',
		files: [catalog, main, css],
		findings: ['Matched the Windows branch container, close control and link placement on both layouts.', 'Desktop reference contains a different Home hero composition under the backdrop.'],
	},
	{
		ids: ['1CV8-0', '1CY4-0'], state: 'help-menu', path: '/',
		files: [theme + 'header.php', theme + 'template-parts/header/help-menu.php', catalog, main, css],
		findings: ['Replaced the clipped desktop dropdown and the direct mobile FAQ jump with the Help panel and real destinations.', 'Desktop reference contains a different Home hero composition under the backdrop.'],
	},
	{
		ids: ['1CZP-0', '1D2L-0'], state: 'search-suggestions', path: '/',
		files: [theme + 'template-parts/header/search-form.php', main, css, theme + 'assets/css/design-system.css', theme + 'assets/js/search-suggestions.js'],
		findings: ['Separated the search panel from the header row, fixed the stacking and split desktop and mobile suggestion layouts.', 'The captured real Windows query follows the live relevance ranking and shows different products from the static Paper example.'],
	},
	{
		ids: ['1D40-0', '1D96-0'], state: 'search-results', path: '/?s=Windows',
		files: [theme + 'search.php', theme + 'template-parts/search-inline.php', searchPlugin, css],
		findings: ['Matched the 390px search field and product-media frames to Paper. Product images fit their frames, and the breadcrumb uses one separator.', 'Real search gives a different result count and ordering. The mobile example shows one static card, while the local route displays all real results.'],
	},
	{
		ids: ['1DC4-0', '1DFP-0'], state: 'search-empty', path: '/?s=Windows+99',
		files: [theme + 'search.php', theme + 'template-parts/search-inline.php', searchPlugin, css],
		findings: ['Used the full-width form, left-aligned empty panel, truthful query message and functional clear/catalog actions.', 'Footer remains shared and includes the requested DUALWEB link.'],
	},
	{
		ids: ['1DIA-0', '1DLO-0'], state: 'http-404', path: '/this-page-does-not-exist-paper-qa/',
		files: [theme + '404.php', theme + 'header.php', theme + 'template-parts/search-inline.php', css],
		findings: ['Replaced the illustration with the Paper 404 layout and an operational search form. Verified actual HTTP 404.', 'Footer remains shared and includes the requested DUALWEB link.'],
	},
];

const selected = new Set(process.argv.slice(2));
for (const entry of states) {
	for (const id of entry.ids) {
		if (selected.size && !selected.has(id)) continue;
		const output = join('artifacts', 'redesign', 'parity', id);
		execFileSync(process.execPath, [
			'scripts/create-visual-parity.mjs',
			'--paper', join(output, 'paper.png'),
			'--actual', join(output, 'actual.png'),
			'--output', output,
			'--paper-id', id,
			'--url', new URL(entry.path, origin).href,
			'--state', entry.state,
			'--review', 'Compared native-size renders. See findings and diff for remaining visual differences.',
			...entry.findings.flatMap((finding) => ['--finding', finding]),
			...entry.files.flatMap((file) => ['--changed-file', file]),
		], { stdio: 'inherit' });
		console.log(`Compared ${id}`);
	}
}
