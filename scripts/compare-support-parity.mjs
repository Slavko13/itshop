import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const base = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const sections = [
	{
		ids: ['19IN-0', '19PO-0'], route: '/articles/', state: 'article archive, first nine posts',
		files: ['page-all-posts.php', 'functions.php', 'assets/css/articles-paper.css', 'assets/images/paper/archive-articles'],
		findings: ['The first nine published articles use the cover artwork from Paper 5.01, with the approved archive metadata and card spacing.', 'Further posts remain reachable through the existing continuous loading.', 'Shared navigation, footer and font rendering remain visible in the comparison.'],
	},
	{
		ids: ['1AB4-0', '1AFK-0'], route: '/faq/', state: 'FAQ, first answer expanded',
		files: ['page-faq.php', 'assets/css/page-faq.css'],
		findings: ['The desktop FAQ uses the two-column comparison and grouped follow-up rows. Mail and Telegram are separate working links.', 'The mobile comparison starts compact and exposes the full answer on demand. All configured questions remain visible, including the additional sixth question.'],
	},
	{
		ids: ['1DVS-0', '1DZM-0'], route: '/privacy/', state: 'full privacy document',
		files: ['page.php', 'assets/css/page-information.css'],
		findings: ['Aligned the title and table of contents, preserved navigable numbered sections and moved the document date below the body.', 'The approved store policy is needed to close content parity: the stored WordPress policy has nine full sections and the Paper preview has six short summaries.'],
	},
];

for (const section of sections) {
	for (const id of section.ids) {
		const target = join('artifacts', 'redesign', 'parity', id);
		execFileSync(process.execPath, [
			'scripts/create-visual-parity.mjs',
			'--paper', join(target, 'paper.png'),
			'--actual', join(target, 'actual.png'),
			'--output', target,
			'--paper-id', id,
			'--url', new URL(section.route, base).href,
			'--state', section.state,
			'--review', 'compared with differences',
			'--comment', 'Compared with the stored original Paper export. Paper Desktop was disconnected, so separate feedback threads could not be reopened.',
			...section.findings.flatMap((finding) => ['--finding', finding]),
			...section.files.flatMap((file) => ['--changed-file', theme + file]),
		], { stdio: 'inherit' });
		console.log(`Compared ${id}`);
	}
}
