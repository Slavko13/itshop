import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const username = process.env.ITSOFT_ACCOUNT_USER || 'itsoft-paper-account-owner';
const password = process.env.ITSOFT_ACCOUNT_PASSWORD || 'PaperAccountOwner-2026!';
const issuedOrderId = Number(process.env.ITSOFT_ISSUED_ORDER_ID || 0);
const foreignOrderId = Number(process.env.ITSOFT_FOREIGN_ORDER_ID || 0);
const foreignAssignmentId = Number(process.env.ITSOFT_FOREIGN_ASSIGNMENT_ID || 0);
const expectedKey = process.env.ITSOFT_EXPECTED_LICENSE || 'PAPER-ACCOUNT-OWNER-2026-00001';
const authCookieName = process.env.ITSOFT_AUTH_COOKIE_NAME || '';
const ownerAuthCookie = process.env.ITSOFT_OWNER_AUTH_COOKIE || '';
const emptyAuthCookie = process.env.ITSOFT_EMPTY_AUTH_COOKIE || '';

if (!issuedOrderId || !foreignOrderId || !foreignAssignmentId) {
	throw new Error('Set ITSOFT_ISSUED_ORDER_ID, ITSOFT_FOREIGN_ORDER_ID and ITSOFT_FOREIGN_ASSIGNMENT_ID from the setup fixture output.');
}

const profileDir = mkdtempSync(join(tmpdir(), 'itsoft-account-data-'));
const artifactsDir = join(process.cwd(), 'artifacts', 'paper-account-data');
mkdirSync(artifactsDir, { recursive: true });
const chrome = spawn(chromePath, [
	'--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--no-first-run',
	'--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
async function getTarget() {
	const portFile = join(profileDir, 'DevToolsActivePort');
	for (let attempt = 0; attempt < 100; attempt += 1) {
		if (existsSync(portFile)) {
			const [port] = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
			const response = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
			if (response.ok) return response.json();
		}
		await delay(100);
	}
	throw new Error('Chrome DevTools endpoint did not become ready.');
}

const target = await getTarget();
const socket = new WebSocket(target.webSocketDebuggerUrl);
const pending = new Map();
const listeners = new Map();
let nextId = 0;
await new Promise((resolve, reject) => {
	socket.addEventListener('open', resolve, { once: true });
	socket.addEventListener('error', reject, { once: true });
});
socket.addEventListener('message', ({ data }) => {
	const message = JSON.parse(data);
	if (message.id && pending.has(message.id)) {
		const request = pending.get(message.id);
		pending.delete(message.id);
		message.error ? request.reject(new Error(message.error.message)) : request.resolve(message.result);
		return;
	}
	if (message.method && listeners.has(message.method)) listeners.get(message.method).splice(0).forEach((fn) => fn(message.params));
});

function command(method, params = {}) {
	const id = ++nextId;
	return new Promise((resolve, reject) => {
		pending.set(id, { resolve, reject });
		socket.send(JSON.stringify({ id, method, params }));
	});
}

function once(method) {
	return new Promise((resolve) => {
		if (!listeners.has(method)) listeners.set(method, []);
		listeners.get(method).push(resolve);
	});
}

async function evaluate(expression) {
	const response = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
	if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
	return response.result.value;
}

async function navigate(path) {
	const loaded = once('Page.loadEventFired');
	await command('Page.navigate', { url: new URL(path, baseUrl).toString() });
	await Promise.race([loaded, delay(5000)]);
	await delay(350);
}

async function viewport(width, height = 1000) {
	await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600, screenWidth: width, screenHeight: height });
}

async function screenshot(name) {
	const metrics = await evaluate(`({ width: Math.max(document.documentElement.scrollWidth, innerWidth), height: Math.max(document.documentElement.scrollHeight, innerHeight) })`);
	const response = await command('Page.captureScreenshot', {
		format: 'png',
		captureBeyondViewport: true,
		clip: { x: 0, y: 0, width: metrics.width, height: metrics.height, scale: 1 },
	});
	writeFileSync(join(artifactsDir, name), Buffer.from(response.data, 'base64'));
}

async function waitFor(expression, timeout = 5000) {
	const started = Date.now();
	while (Date.now() - started < timeout) {
		if (await evaluate(expression)) return;
		await delay(100);
	}
	throw new Error(`Timed out waiting for ${expression}`);
}

async function login(login, pass) {
	await command('Network.clearBrowserCookies');
	await navigate('/my-account/');
	const loaded = once('Page.loadEventFired');
	const submitted = await evaluate(`(() => {
		const user = document.querySelector('#username');
		const password = document.querySelector('#password');
		const submit = document.querySelector('button[name="login"]');
		if (!user || !password || !submit) return false;
		user.value = ${JSON.stringify(login)};
		password.value = ${JSON.stringify(pass)};
		user.dispatchEvent(new Event('input', { bubbles: true }));
		password.dispatchEvent(new Event('input', { bubbles: true }));
		submit.click();
		return true;
	})()`);
	if (!submitted) throw new Error(`Login form not found for ${login}.`);
	await Promise.race([loaded, delay(5000)]);
	await delay(350);
	const state = await evaluate(`({ loggedIn: document.body.classList.contains('logged-in'), url: location.href, error: document.querySelector('.woocommerce-error')?.innerText.trim() || '', username: document.querySelector('#username')?.value || '' })`);
	if (!state.loggedIn) throw new Error(`Login failed for ${login}: ${JSON.stringify(state)}`);
}

async function authenticate(accountLogin, pass, cookieValue) {
	if (!authCookieName || !cookieValue) {
		await login(accountLogin, pass);
		return;
	}
	await command('Network.clearBrowserCookies');
	await command('Network.setCookie', { name: authCookieName, value: cookieValue, url: baseUrl, path: '/', httpOnly: true, secure: false, sameSite: 'Lax' });
	await navigate('/my-account/');
	if (!(await evaluate(`document.body.classList.contains('logged-in')`))) throw new Error(`Fixture auth cookie failed for ${accountLogin}.`);
}

const results = [];
function check(name, condition, details = '') {
	results.push({ name, pass: Boolean(condition), details });
	console.log(`${condition ? 'PASS' : 'FAIL'} ${name}${details ? ` ${details}` : ''}`);
}

await command('Page.enable');
await command('Runtime.enable');
await command('Network.enable');
await command('Browser.grantPermissions', { origin: baseUrl, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }).catch(() => {});

try {
	await viewport(1440, 1100);
	await authenticate(username, password, ownerAuthCookie);
	await navigate('/my-account/orders/');
	const desktopOrders = await evaluate(`(() => ({
		table: getComputedStyle(document.querySelector('.account-orders-table')).display,
		mobile: getComputedStyle(document.querySelector('.account-orders-mobile')).display,
		issued: Boolean(document.querySelector('a[href*="/view-order/${issuedOrderId}/"]')),
		foreign: document.body.innerText.includes('№ ${foreignOrderId}'),
		overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
		rows: document.querySelectorAll('.account-orders-table__row:not(.account-orders-table__row--head)').length,
	}))()`);
	check('desktop order table is populated', desktopOrders.table !== 'none' && desktopOrders.mobile === 'none' && desktopOrders.issued && desktopOrders.rows >= 2, JSON.stringify(desktopOrders));
	check('foreign order is excluded from owner history', !desktopOrders.foreign);
	check('desktop orders have no page overflow', desktopOrders.overflow <= 1, `overflow=${desktopOrders.overflow}`);
	await screenshot('orders-1440.png');

	await navigate(`/my-account/view-order/${issuedOrderId}/`);
	const detail = await evaluate(`(() => ({
		hasDetail: Boolean(document.querySelector('.account-order-detail')),
		hasOrder: (document.querySelector('.account-order-detail__head h2')?.textContent || '').trim().startsWith('Заказ №'),
		items: document.querySelectorAll('.account-order-detail__item').length,
		legacyTables: document.querySelectorAll('.woocommerce-order-details, table.shop_table').length,
		licenseLink: document.querySelector('.account-order-detail__delivery a')?.href.includes('/licenses') || false,
		overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
	}))()`);
	check('order detail matches custom card without duplicate Woo tables', detail.hasDetail && detail.hasOrder && detail.items >= 1 && detail.legacyTables === 0 && detail.licenseLink, JSON.stringify(detail));
	check('desktop order detail has no page overflow', detail.overflow <= 1, `overflow=${detail.overflow}`);
	await screenshot('order-detail-1440.png');

	await navigate(`/my-account/view-order/${foreignOrderId}/`);
	const foreignDetail = await evaluate(`({ exposed: Boolean(document.querySelector('.account-order-detail')) && document.body.innerText.includes('Заказ № ${foreignOrderId}'), url: location.pathname })`);
	check('foreign order detail is denied', !foreignDetail.exposed, JSON.stringify(foreignDetail));

	await navigate('/my-account/licenses/');
	const licenseInitial = await evaluate(`(() => ({
		issued: document.querySelectorAll('.account-license-entry--issued').length,
		pending: document.querySelectorAll('.account-license-entry--pending').length,
		rawKeyInHtml: document.documentElement.innerHTML.includes(${JSON.stringify(expectedKey)}),
		foreignOrder: document.body.innerText.includes('№ ${foreignOrderId}'),
		button: document.querySelector('[data-account-license-action]')?.textContent.trim() || '',
	}))()`);
	check('license archive contains issued and pending owner rows', licenseInitial.issued >= 1 && licenseInitial.pending >= 1, JSON.stringify(licenseInitial));
	check('license plaintext is not embedded before reveal', !licenseInitial.rawKeyInHtml);
	check('foreign license is excluded from archive', !licenseInitial.foreignOrder);
	check('license starts with reveal action', licenseInitial.button === 'Показать ключ');
	await screenshot('licenses-hidden-1440.png');

	await evaluate(`document.querySelector('[data-account-license-action]')?.click()`);
	await waitFor(`document.querySelector('[data-account-license-value]')?.textContent === ${JSON.stringify(expectedKey)}`);
	await waitFor(`document.querySelector('[data-account-license-action]')?.disabled === false`);
	const revealed = await evaluate(`(() => ({ value: document.querySelector('[data-account-license-value]')?.textContent || '', button: document.querySelector('[data-account-license-action]')?.textContent.trim() || '', state: document.querySelector('[data-account-license-control]')?.dataset.state || '' }))()`);
	check('owned license reveals through protected AJAX', revealed.value === expectedKey && revealed.button === 'Скопировать ключ' && revealed.state === 'revealed', JSON.stringify(revealed));

	/* Headless Windows Chrome denies the system clipboard even with CDP grants. */
	await evaluate(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value) => { window.__itsoftCopiedValue = value; } } })`);
	await evaluate(`document.querySelector('[data-account-license-action]')?.click()`);
	await delay(800);
	const copied = await evaluate(`(() => ({ state: document.querySelector('[data-account-license-control]')?.dataset.state || '', button: document.querySelector('[data-account-license-action]')?.textContent.trim() || '', disabled: document.querySelector('[data-account-license-action]')?.disabled || false, notice: !document.querySelector('[data-account-license-copied]')?.hidden, copiedValue: window.__itsoftCopiedValue || '', error: document.querySelector('[data-account-license-error]')?.textContent.trim() || '' }))()`);
	check('copy action reaches copied confirmation state', copied.state === 'copied' && copied.button === 'Скопировано' && copied.notice && copied.copiedValue === expectedKey, JSON.stringify(copied));
	await screenshot('licenses-copied-1440.png');

	const foreignAjax = await evaluate(`(async () => {
		const text = [...document.scripts].map((node) => node.textContent || '').find((value) => value.includes('itsoft_account_reveal_license')) || '';
		const nonce = (text.match(/"nonce":"([^"]+)"/) || [])[1] || '';
		const body = new URLSearchParams({ action: 'itsoft_account_reveal_license', nonce, assignment_id: '${foreignAssignmentId}' });
		const response = await fetch('/wp-admin/admin-ajax.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: body.toString() });
		const json = await response.json();
		return { status: response.status, success: json.success };
	})()`);
	check('protected reveal rejects a foreign assignment', foreignAjax.status === 403 && foreignAjax.success === false, JSON.stringify(foreignAjax));

	await viewport(390, 1200);
	await navigate('/my-account/orders/');
	const mobileOrders = await evaluate(`(() => ({ table: getComputedStyle(document.querySelector('.account-orders-table')).display, mobile: getComputedStyle(document.querySelector('.account-orders-mobile')).display, cards: document.querySelectorAll('.account-order-mobile-card').length, overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth) }))()`);
	check('mobile order history uses cards', mobileOrders.table === 'none' && mobileOrders.mobile !== 'none' && mobileOrders.cards >= 2, JSON.stringify(mobileOrders));
	check('mobile orders have no page overflow', mobileOrders.overflow <= 1, `overflow=${mobileOrders.overflow}`);
	await screenshot('orders-390.png');

	await navigate('/my-account/licenses/');
	const mobileLicenses = await evaluate(`({ overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), controls: document.querySelectorAll('.account-license-entry__control').length })`);
	check('mobile licenses fit the viewport', mobileLicenses.controls >= 1 && mobileLicenses.overflow <= 1, JSON.stringify(mobileLicenses));
	await screenshot('licenses-390.png');

	await viewport(390, 1000);
	await authenticate('itsoft-paper-account-empty', 'PaperAccountEmpty-2026!', emptyAuthCookie);
	await navigate('/my-account/orders/');
	check('empty customer sees orders empty state', await evaluate(`Boolean(document.querySelector('.account-data-empty--orders'))`));
	await navigate('/my-account/licenses/');
	const emptyLicenses = await evaluate(`({ empty: Boolean(document.querySelector('.account-data-empty--licenses')), entries: document.querySelectorAll('.account-license-entry').length, overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth) })`);
	check('empty customer sees license empty state', emptyLicenses.empty && emptyLicenses.entries === 0 && emptyLicenses.overflow <= 1, JSON.stringify(emptyLicenses));
	await screenshot('licenses-empty-390.png');

	const failed = results.filter((result) => !result.pass);
	console.log(`\n${results.length - failed.length}/${results.length} account data checks passed.`);
	if (failed.length) process.exitCode = 1;
} finally {
	socket.close();
	chrome.kill();
	await delay(350);
	await rm(profileDir, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 }).catch(() => {});
}
