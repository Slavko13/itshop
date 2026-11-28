import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const theme = 'www/itsoft.store/wp-content/themes/itsoft/';
const checkoutFiles = ['assets/css/cart.css', 'page-checkout.php', 'assets/js/checkout-page.js', 'woocommerce/checkout/form-checkout.php', 'woocommerce/checkout/review-order.php'];
const resultFiles = ['assets/css/cart.css', 'page-checkout.php', 'woocommerce/checkout/thankyou.php'];
const groups = [
	[['149R-0', '14FL-0'], 'filled-cart', '/cart/', ['assets/css/cart.css', 'page-cart.php', 'woocommerce/cart/cart.php'], 'The real product and WooCommerce total remain dynamic. The native rows and form align on 390px, including the 302×34 total row and 113×44 coupon button.'],
	[['14JK-0', '14NI-0'], 'empty-cart', '/cart/', ['assets/css/cart.css', 'template-parts/cart/empty-state.php'], 'The page and AJAX empty state share the Paper composition, icons and catalog action.'],
	[['14PT-0', '14V5-0'], 'guest-checkout', '/checkout/', checkoutFiles, 'The completed cart step, contact card, order summary and position of the payment action use the Paper geometry. The configured local payment gateway and WooCommerce fixture product differ from the sample. Guest checkout remained unsubmitted.'],
	[['14ZU-0', '155N-0'], 'checkout-coupon-and-note', '/checkout/', checkoutFiles, 'The persistent optional panel opens via the coupon action or the note checkbox. The checkout shows the configured test gateway and actual cart data.'],
	[['15BG-0', '15GR-0'], 'checkout-signed-in', '/checkout/', checkoutFiles, 'The existing local account keeps its locked email and renders the signed-in badge. Fixture account details, gateway and product are not the sample values.'],
	[['15M2-0', '15RI-0'], 'checkout-email-mismatch', '/checkout/', checkoutFiles, 'The intercepted WooCommerce response puts the summary before the form and associates the mismatch with the confirmation field. No checkout request was sent to the server.'],
	[['15WB-0', '160N-0'], 'order-waiting-visual-fixture', '/checkout/order-received/', resultFiles, 'An in-memory copy of an existing local fixture order rendered the production template with pending status. The breadcrumbs, title and 24px progress row align with the left grid edge. The order summary uses the Paper dividers and 281px height for the comparable item count.'],
	[['164D-0', '168P-0'], 'order-failed-visual-fixture', '/checkout/order-received/', resultFiles, 'An in-memory copy of an existing local fixture order rendered the production template and native retry link. The retry was not executed.'],
	[['16CF-0', '16GR-0'], 'order-paid-visual-fixture', '/checkout/order-received/', resultFiles, 'An in-memory paid and key-email-sent state exercised the production template without invoking fulfillment hooks or email. The desktop preview keeps the existing action in the row; the mobile preview stacks below the two main actions as shown in Paper. Playwright opens and closes the preview by keyboard.'],
	[['16KJ-0', '16L3-0'], 'license-email-html-preview', '/paper-local-email-qa/', [], 'The actual WooCommerce HTML email template was rendered offline with a demo key. The copy action links to the protected order page because email clients do not run clipboard JavaScript. No email was sent.'],
];
const base = new URL(process.env.ITSOFT_BASE_URL || 'http://localhost:8080');
const selected = new Set(process.argv.slice(2));
for (const [ids, state, route, files, finding] of groups) {
	for (const id of ids) {
		if (selected.size && !selected.has(id)) continue;
		const folder = join('artifacts', 'redesign', 'parity', id);
		const paper = join(folder, 'paper.png');
		const actual = join(folder, 'actual.png');
		if (!existsSync(paper) || !existsSync(actual)) throw new Error(`Missing visual evidence for ${id}.`);
		const notes = state.startsWith('license-email') ? [finding] : [finding, 'Shared storefront data, account details, or footer content can differ from the design sample.'];
		execFileSync(process.execPath, ['scripts/create-visual-parity.mjs', '--paper', paper, '--actual', actual,
			'--output', folder, '--paper-id', id, '--url', new URL(route, base).href, '--state', state,
			'--review', 'Native dimensions compared. See residual differences in the overlay and pixel diff.',
			'--comment', 'Reviewed Maria’s original Paper feedback and the canonical purchase artboards.',
			...notes.flatMap(note => ['--finding', note]),
			...files.flatMap(file => ['--changed-file', theme + file]),
		], { stdio: 'inherit' });
		console.log(`Compared ${id}`);
	}
}
