import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = 'artifacts/redesign/parity';
const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const css = theme + 'assets/css/paper-redesign.css';
const loginTemplate = theme + 'woocommerce/myaccount/form-login.php';
const accountCover = theme + 'assets/images/paper/account-cover.svg';
const base = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
const boards = [
	{
		ids: ['16LN-0', '16PX-0'], state: 'account-login', path: '/my-account/',
		files: [css, loginTemplate, accountCover, theme + 'assets/css/account.css'],
		findings: ['The desktop gradient and white mark come from Paper. Mobile keeps the exact three gradient layers and the 318×154 cover.'],
	},
	{
		ids: ['16SJ-0', '16VV-0'], state: 'account-registration', path: '/my-account/',
		files: [css, loginTemplate, accountCover, theme + 'assets/css/account.css'],
		findings: ['Registration shares the native account cover on both widths.', '390px Paper shows an inline password and consent checkbox. The shop currently generates a password-creation link and prints the configured WooCommerce privacy disclosure.'],
	},
	{
		ids: ['16YF-0', '171Z-0'], state: 'account-recovery-request', path: '/my-account/lost-password/',
		files: [css], findings: ['Restored the 46px field and the compact desktop and full-width mobile action. Aligned the account-access panel and the recovery page spacing.'],
	},
	{
		ids: ['174F-0', '177W-0'], state: 'account-recovery-sent', path: '/my-account/lost-password/?reset-link-sent=true',
		files: [css], findings: ['Reproduced the confirmation endpoint without sending email. Restored the shorter desktop panel and preserved the mobile link layout.'],
	},
	{
		ids: ['17A9-0', '17DX-0'], state: 'account-recovery-new-password', path: '/my-account/lost-password/?show-reset-form=true',
		files: [css], findings: ['Used a disposable, valid WooCommerce recovery token. Kept test credentials and token out of this report. Preserved the two password fields and their display controls.'],
	},
	{
		ids: ['17GH-0', '17JV-0'], state: 'account-recovery-success', path: '/my-account/?password-reset=true',
		files: [css], findings: ['Reproduced the completion view and corrected the separate desktop panel heights and 14px mobile gap.'],
	},
	{
		ids: ['17N9-0', '17QO-0'], state: 'account-recovery-expired', path: '/my-account/lost-password/?show-reset-form=true',
		files: [css], findings: ['Reproduced the browser-visible missing/expired token response. Aligned the new-link action and gap before the supporting panel.'],
	},
	{
		ids: ['17U3-0', '17Z9-0'], state: 'account-dashboard-empty', path: '/my-account/',
		files: [css, theme + 'woocommerce/myaccount/dashboard.php', theme + 'woocommerce/myaccount/navigation.php'],
		findings: ['Flattened nested legacy navigation styling and aligned the responsive account shell. The empty local fixture does not have a temporary-password flag. Both layouts retain the license archive link.'],
	},
	{
		ids: ['1826-0', '186V-0'], state: 'account-order-history', path: '/my-account/orders/',
		files: [css, theme + 'assets/css/account-data.css', theme + 'woocommerce/myaccount/orders.php', theme + 'page-my-account.php', theme + 'woocommerce/myaccount/navigation.php'],
		findings: ['Styled the history as a bordered purchases list using real product names, links and WooCommerce statuses. Kept the date, amount, payment and cancellation actions available where applicable. Fixture dates, products, amounts and statuses differ from the static Paper sample.'],
	},
	{
		ids: ['189C-0', '18DI-0'], state: 'account-orders-empty', path: '/my-account/orders/', liveFeedback: true,
		files: [theme + 'assets/css/account-data.css', theme + 'woocommerce/myaccount/orders.php'],
		findings: ['Aligned the heading, receipt icon, text wrapping and catalog action. The actual account has an additional link to its license archive.'],
	},
	{
		ids: ['18FX-0', '18KH-0'], state: 'account-order-details', path: '/my-account/view-order/' + (process.env.ITSOFT_ISSUED_ORDER_ID || '{local-fixture-id}') + '/',
		files: [css, theme + 'assets/css/account-data.css', theme + 'woocommerce/myaccount/view-order.php'],
		findings: ['Aligned mobile card padding and the responsive order/status row. Existing local fixture data differ from the sample order. Activation opens the existing customer-owned license archive.'],
	},
	{
		ids: ['18NA-0', '18RL-0', '18U5-0', '18YJ-0'], state: 'account-license-revealed', path: '/my-account/licenses/', liveFeedback: true,
		stateById: { '18U5-0': 'account-license-copied', '18YJ-0': 'account-license-copied' },
		files: [theme + 'assets/css/account-data.css', theme + 'page-my-account.php', 'www/itsoft.store/wp-content/plugins/itsoft-license-fulfillment/includes/class-customer-account.php'],
		findings: ['The protected reveal and copy controls remain functional. The mobile image starts at the top of the product row, the copied control uses the same column proportions as Paper, and the desktop confirmation keeps the 16px gap.', 'The fixture contains issued and pending orders. The actual order number and date wrap on mobile. The copied-state artboard depicts an expanded sidebar; the live account keeps its compact navigation when a key is copied.'],
	},
	{
		ids: ['199I-0', '19FY-0'], state: 'account-profile', path: '/my-account/edit-account/', liveFeedback: true,
		files: [theme + 'assets/css/account-data.css', theme + 'woocommerce/myaccount/form-edit-account.php'],
		findings: ['Aligned the 46px fields and 48px/44px save actions. The desktop password and save panels share a border; the mobile password control opens and focuses the current password field.', 'The fixture uses its stored customer details and a permanent password, so there is no temporary-password banner.'],
	},
];

const selected = new Set(process.argv.slice(2));
for (const board of boards) {
	for (const id of board.ids) {
		if (selected.size && !selected.has(id)) continue;
		const directory = join(root, id);
		const paper = join(directory, 'paper.png');
		const actual = join(directory, 'actual.png');
		if (!existsSync(paper) || !existsSync(actual)) {
			console.log(`Missing render for ${id}`);
			continue;
		}
		execFileSync(process.execPath, [
			'scripts/create-visual-parity.mjs',
			'--paper', paper, '--actual', actual, '--output', directory, '--paper-id', id,
			'--url', new URL(board.path, base).href, '--state', board.stateById?.[id] || board.state,
			'--review', 'captured and compared; remaining differences',
			'--comment', board.liveFeedback
				? 'Reviewed Maria’s live comments on purchase history and retaining account sign-in.'
				: 'Compared the stored native Paper export. The live feedback page was unavailable during this pass.',
			...board.findings.flatMap(finding => ['--finding', finding]),
			'--finding', 'The shared footer typography and the live DUALWEB link differ from the source.',
			...board.files.flatMap(file => ['--changed-file', file]),
		], { stdio: 'inherit' });
		console.log(`Compared ${id}`);
	}
}
