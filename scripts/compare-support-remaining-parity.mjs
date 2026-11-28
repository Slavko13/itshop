import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const base = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const sections = [
	[['19VM-0', '1A19-0'], '/stati/ustanovka-windows-11-bez-interneta-i-akkaunta-microsoft/', 'Windows 11 installation article', ['single-post.php', 'assets/css/articles-paper.css'], 'Native cover applied. The page keeps the published article and related links, which differ from the Paper sample.'],
	[['1A4I-0', '1A8B-0'], '/how-to-buy/', 'purchase guidance', ['page-how-to-buy.php', 'assets/css/page-information.css'], 'Separate mail, Telegram and FAQ actions restored with native responsive sizing.'],
	[['1AIJ-0', '1ANY-0'], '/reviews/', 'public reviews, signed out', ['page-reviews.php', 'assets/css/page-reviews.css', 'inc/all-reviews.php'], 'The Paper example includes a static form and counter. Maria requires purchase verification, so the guest sees sign-in and the actual public reviews. The mobile product selector is available to buyers.', 'Maria requested reviews only from purchasers.'],
	[['1AQN-0', '1AUJ-0'], '/obmen-i-vozvrat/', 'returns and support', ['page-obmen-i-vozvrat.php', 'assets/css/page-information.css'], 'The mobile order help panel leads. Published policy, instructions and warranty remain readable below the panel.'],
	[['1AWS-0', '1B3M-0'], '/download/', 'download landing', ['page-distributions.php'], 'The search leads directly to the real distribution archive. Counts and recent rows reflect the local database.'],
	[['1B86-0', '1BE5-0'], '/distribution/', 'distribution archive', ['archive-distribution.php', 'assets/css/distribution-redesign.css', 'template-parts/distribution-card.php'], 'Six rows per page, native thumbnails, wrapping category tabs and real pagination. Sort order and files follow the local database.', 'Maria requested editable categories and distribution assignment through WordPress.'],
	[['1BK4-0', '1BP4-0'], '/download/microsoft-office/', 'Microsoft Office downloads', ['taxonomy-download.php', 'template-parts/distribution-category-nav.php', 'assets/css/distribution-redesign.css'], 'Taxonomy and descendant records are dynamic. Category descriptions and records can differ from the sample.', 'Maria requested editable categories and distribution assignment through WordPress.'],
	[['1BU4-0', '1BYE-0'], '/download/ofisnye-prilozheniya/', 'office applications downloads', ['taxonomy-download.php', 'template-parts/distribution-category-nav.php', 'assets/css/distribution-redesign.css'], 'Public program listing comes from the selected WordPress term.'],
	[['1C2O-0', '1C6A-0'], '/distribution/?dist=Office+2099', 'empty distribution search', ['archive-distribution.php', 'inc/distribution-post-type.php', 'template-parts/distribution-search-empty.php', 'template-parts/distribution-search-form.php', 'assets/css/distribution-redesign.css'], 'Server-side search includes every page. Empty-copy and clear actions preserve the real context.'],
	[['1C9W-0', '1CES-0'], '/distribution/microsoft-project-2021-professional/', 'Microsoft Project distribution', ['single-distribution.php', 'assets/css/distribution-redesign.css'], 'The site honors existing file availability and link protection. The Paper download CTA can differ from the local unapproved-file state.'],
	[['1DO2-0', '1DRX-0'], '/terms/', 'user agreement', ['page.php', 'assets/css/page-information.css'], 'The WordPress document is retained in full. Paper contains an abridged sample of the legal text.'],
	[['1E2G-0', '1E6B-0'], '/offer/', 'public offer', ['page.php', 'assets/css/page-information.css'], 'The WordPress offer remains in full. The Paper sample has a different body length.'],
	[['21JY-0', '221K-0'], '/', 'unanswered cookie notice', ['assets/css/paper-redesign.css'], 'The consent card matches the 548×238 and 366×318 Paper frames, with a 44×44 close target. The home page behind it retains the current design and content.'],
];

const selected = new Set(process.argv.slice(2));
for (const [ids, route, state, files, finding, comment] of sections) {
	for (const id of ids) {
		if (selected.size && !selected.has(id)) continue;
		const directory = join('artifacts', 'redesign', 'parity', id);
		execFileSync(process.execPath, [
			'scripts/create-visual-parity.mjs', '--paper', join(directory, 'paper.png'),
			'--actual', join(directory, 'actual.png'), '--output', directory, '--paper-id', id,
			'--url', new URL(route, base).href, '--state', state, '--review', 'Compared using a native Paper export. See visible differences and site-state notes.',
			'--finding', finding, ...(comment ? ['--comment', comment] : []),
			...files.flatMap(file => ['--changed-file', theme + file]),
		], { stdio: 'inherit' });
		console.log(`Compared ${id}`);
	}
}
