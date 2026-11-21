import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const username = process.env.ITSOFT_ACCOUNT_USER || '';
const password = process.env.ITSOFT_ACCOUNT_PASSWORD || '';
const recoveryUrl = process.env.ITSOFT_RECOVERY_URL || '';
const capture = process.env.ITSOFT_CAPTURE_ACCOUNT === '1';
const outputDir = resolve(process.cwd());

if (!username || !password) {
	throw new Error('Set ITSOFT_ACCOUNT_USER and ITSOFT_ACCOUNT_PASSWORD.');
}

const profileDir = mkdtempSync(join(tmpdir(), 'itsoft-account-responsive-'));
const chrome = spawn(chromePath, [
	'--headless=new',
	'--disable-gpu',
	'--disable-software-rasterizer',
	'--no-sandbox',
	'--hide-scrollbars',
	'--no-first-run',
	'--no-default-browser-check',
	'--remote-debugging-port=0',
	`--user-data-dir=${profileDir}`,
	'about:blank',
], { stdio: 'ignore', windowsHide: true });

const delay = (milliseconds) => new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));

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
const events = new Map();
let nextId = 0;

await new Promise((resolveOpen, reject) => {
	socket.addEventListener('open', resolveOpen, { once: true });
	socket.addEventListener('error', reject, { once: true });
});

socket.addEventListener('message', ({ data }) => {
	const message = JSON.parse(data);
	if (message.id && pending.has(message.id)) {
		const request = pending.get(message.id);
		pending.delete(message.id);
		message.error ? request.rejectPromise(new Error(message.error.message)) : request.resolvePromise(message.result);
		return;
	}
	if (message.method && events.has(message.method)) {
		const listeners = events.get(message.method).splice(0);
		listeners.forEach((listener) => listener(message.params));
	}
});

function command(method, params = {}) {
	const id = ++nextId;
	return new Promise((resolvePromise, rejectPromise) => {
		pending.set(id, { resolvePromise, rejectPromise });
		socket.send(JSON.stringify({ id, method, params }));
	});
}

function once(method) {
	return new Promise((resolveEvent) => {
		if (!events.has(method)) events.set(method, []);
		events.get(method).push(resolveEvent);
	});
}

async function evaluate(expression) {
	const response = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
	if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
	return response.result.value;
}

async function navigate(path) {
	const loaded = once('Page.loadEventFired');
	await command('Page.navigate', { url: new URL(path, baseUrl).toString() });
	await loaded;
	await delay(450);
	await evaluate('window.scrollTo(0, 0)');
}

async function setViewport(width, height = 1200) {
	await command('Emulation.setDeviceMetricsOverride', {
		width,
		height,
		deviceScaleFactor: 1,
		mobile: width < 600,
		screenWidth: width,
		screenHeight: height,
	});
}

async function screenshot(name) {
	const result = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
	writeFileSync(join(outputDir, name), Buffer.from(result.data, 'base64'));
}

async function login() {
	await setViewport(1280, 1000);
	await navigate('/my-account/');
	const loaded = once('Page.loadEventFired');
	const clicked = await evaluate(`(() => {
		const user = document.querySelector('#username');
		const pass = document.querySelector('#password');
		const button = document.querySelector('button[name="login"]');
		if (!user || !pass || !button) return false;
		user.value = ${JSON.stringify(username)};
		pass.value = ${JSON.stringify(password)};
		user.dispatchEvent(new Event('input', { bubbles: true }));
		pass.dispatchEvent(new Event('input', { bubbles: true }));
		button.click();
		return true;
	})()`);
	if (!clicked) throw new Error('Login form was not found.');
	await Promise.race([loaded, delay(5000)]);
	await delay(500);
	const state = await evaluate(`({ loggedIn: document.body.classList.contains('logged-in'), url: location.href, errors: document.querySelector('.woocommerce-error')?.innerText || '' })`);
	if (!state.loggedIn) throw new Error(`Login failed at ${state.url}: ${state.errors}`);
}

await command('Page.enable');
await command('Runtime.enable');
await command('Network.enable');

const checks = [];

try {
	for (const width of [393, 768, 1280]) {
		await setViewport(width, width < 600 ? 1500 : 1100);
		await navigate('/my-account/');
		const guest = await evaluate(`(() => {
			const card = document.querySelector('.account-auth');
			const form = document.querySelector('.account-form');
			const cardRect = card?.getBoundingClientRect();
			const formRect = form?.getBoundingClientRect();
			return {
				viewport: innerWidth,
				scrollWidth: document.documentElement.scrollWidth,
				hasAuth: !!card,
				cardLeft: cardRect?.left || 0,
				cardRight: cardRect?.right || 0,
				formRight: formRect?.right || 0,
				mailNoticeIcons: document.querySelectorAll('.account-form__notice-icon svg').length,
				asideMarks: document.querySelectorAll('.account-auth__aside-mark').length,
				asideMarkSvgVisible: (() => {
					const node = document.querySelector('.account-auth__aside-mark-desktop');
					return Boolean(node && getComputedStyle(node).display !== 'none');
				})(),
				asideMarkMobileVisible: (() => {
					const node = document.querySelector('.account-auth__aside-mark-mobile');
					return Boolean(node && getComputedStyle(node).display !== 'none');
				})(),
				loginLabel: document.querySelector('button[name="login"]')?.textContent.trim() || '',
				visibleForgotLinks: [...document.querySelectorAll('.account-auth__forgot')].filter((node) => getComputedStyle(node).display !== 'none').length,
			};
		})()`);
		const overflow = Math.max(0, guest.scrollWidth - guest.viewport);
		const clipped = Math.max(0, Math.max(guest.cardRight, guest.formRight) - guest.viewport);
		const pass = guest.hasAuth
			&& overflow <= 1
			&& clipped <= 1
			&& guest.mailNoticeIcons === 1
			&& guest.asideMarks === 1
			&& guest.loginLabel === 'Войти'
			&& guest.visibleForgotLinks === 1
			&& guest.asideMarkSvgVisible === (width >= 768)
			&& guest.asideMarkMobileVisible === (width < 768);
		checks.push({ page: 'guest', width, overflow, clipped, pass });
		console.log(`${pass ? 'PASS' : 'FAIL'} guest ${width}px overflow=${overflow}px clipped=${clipped}px card=${guest.cardLeft}-${guest.cardRight}${pass ? '' : ` metrics=${JSON.stringify(guest)}`}`);
	}

	await setViewport(393, 1200);
	await navigate('/my-account/');
	const mobileRegisterState = await evaluate(`(() => {
		const trigger = document.querySelector('[data-auth-panel="login"] [data-auth-tab="register"]');
		trigger?.click();
		return {
			registerActive: document.querySelector('[data-auth-panel="register"]')?.classList.contains('is-active') || false,
			loginHidden: document.querySelector('[data-auth-panel="login"]')?.hidden || false,
			breadcrumb: document.querySelector('.account-page__breadcrumb-current')?.textContent.trim() || '',
			mobileTitle: document.querySelector('[data-auth-panel="register"] .account-auth__mobile-title')?.textContent.trim() || '',
			generatedPasswordNotice: Boolean(document.querySelector('[data-auth-panel="register"] .account-form__notice-icon svg')),
		};
	})()`);
	const mobileRegisterPass = mobileRegisterState.registerActive
		&& mobileRegisterState.loginHidden
		&& mobileRegisterState.breadcrumb === 'Регистрация'
		&& mobileRegisterState.mobileTitle === 'Регистрация'
		&& mobileRegisterState.generatedPasswordNotice;
	checks.push({ page: 'guest-register-mobile', width: 393, pass: mobileRegisterPass });
	console.log(`${mobileRegisterPass ? 'PASS' : 'FAIL'} mobile registration state ${JSON.stringify(mobileRegisterState)}`);

	const mobileLoginState = await evaluate(`(() => {
		document.querySelector('[data-auth-panel="register"] [data-auth-tab="login"]')?.click();
		return {
			loginActive: document.querySelector('[data-auth-panel="login"]')?.classList.contains('is-active') || false,
			registerHidden: document.querySelector('[data-auth-panel="register"]')?.hidden || false,
			breadcrumb: document.querySelector('.account-page__breadcrumb-current')?.textContent.trim() || '',
		};
	})()`);
	const mobileLoginPass = mobileLoginState.loginActive && mobileLoginState.registerHidden && mobileLoginState.breadcrumb === 'Вход и регистрация';
	checks.push({ page: 'guest-login-mobile', width: 393, pass: mobileLoginPass });
	console.log(`${mobileLoginPass ? 'PASS' : 'FAIL'} mobile login state ${JSON.stringify(mobileLoginState)}`);

	await setViewport(1280, 1100);
	await navigate('/my-account/');

	const emptyLogin = await evaluate(`(() => {
		const button = document.querySelector('button[name="login"]');
		button?.click();
		return {
			message: document.querySelector('.woocommerce-error')?.innerText.trim() || '',
			invalid: document.querySelectorAll('.account-form [aria-invalid="true"]').length,
		};
	})()`);
	const emptyLoginPass = (
		emptyLogin.message === 'Заполните обязательные поля: e-mail или имя пользователя и пароль.'
		|| emptyLogin.message === 'Please complete the required fields: email or username and password.'
	) && emptyLogin.invalid === 2;
	checks.push({ page: 'guest-required-fields', width: 1280, pass: emptyLoginPass });
	console.log(`${emptyLoginPass ? 'PASS' : 'FAIL'} empty login required-fields message=${JSON.stringify(emptyLogin.message)}`);

	const recoveryStates = [
		{ name: 'request', path: '/my-account/lost-password/', title: 'Восстановление доступа', hasForm: true, mobileTip: false },
		{ name: 'sent', path: '/my-account/lost-password/?reset-link-sent=true', title: 'Проверьте почту', hasForm: false, mobileTip: false },
		{ name: 'invalid', path: '/my-account/lost-password/?show-reset-form=true', title: 'Ссылка недействительна', hasForm: false, mobileTip: true },
		{ name: 'success', path: '/my-account/?password-reset=true', title: 'Пароль обновлён', hasForm: false, mobileTip: true },
	];

	for (const recoveryCase of recoveryStates) {
		for (const width of [390, 1440]) {
			await setViewport(width, width < 600 ? 1100 : 900);
			await navigate(recoveryCase.path);
			const recovery = await evaluate(`(() => {
				const root = document.querySelector('[data-recovery-state]');
				const tip = document.querySelector('.account-recovery__tip');
				const form = document.querySelector('.account-recovery form');
				return {
					state: root?.dataset.recoveryState || '',
					title: document.querySelector('.account-page__title')?.textContent.trim() || '',
					hasIcon: Boolean(document.querySelector('.account-recovery__icon svg')),
					hasForm: Boolean(form),
					hasNonce: Boolean(form?.querySelector('[name="woocommerce-lost-password-nonce"], [name="woocommerce-reset-password-nonce"]')),
					tipVisible: Boolean(tip && getComputedStyle(tip).display !== 'none'),
					overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
				};
			})()`);
			const expectedTip = width >= 600 || recoveryCase.mobileTip;
			const recoveryPass = recovery.state === recoveryCase.name
				&& recovery.title === recoveryCase.title
				&& recovery.hasIcon
				&& recovery.hasForm === recoveryCase.hasForm
				&& (!recoveryCase.hasForm || recovery.hasNonce)
				&& recovery.tipVisible === expectedTip
				&& recovery.overflow <= 1;
			checks.push({ page: `recovery-${recoveryCase.name}`, width, pass: recoveryPass });
			console.log(`${recoveryPass ? 'PASS' : 'FAIL'} recovery ${recoveryCase.name} ${width}px ${JSON.stringify(recovery)}`);
			if (capture) await screenshot(`account-recovery-${recoveryCase.name}-${width}.png`);
		}
	}

	if (recoveryUrl) {
		await command('Network.clearBrowserCookies');
		await setViewport(1440, 900);
		await navigate(recoveryUrl);
		const newPasswordDesktop = await evaluate(`(() => ({
			state: document.querySelector('[data-recovery-state]')?.dataset.recoveryState || '',
			title: document.querySelector('.account-page__title')?.textContent.trim() || '',
			hasNonce: Boolean(document.querySelector('[name="woocommerce-reset-password-nonce"]')),
			hasResetKey: Boolean(document.querySelector('[name="reset_key"]')?.value),
			hasResetLogin: Boolean(document.querySelector('[name="reset_login"]')?.value),
			tipVisible: getComputedStyle(document.querySelector('.account-recovery__tip')).display !== 'none',
			overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
		}))()`);
		const newPasswordDesktopPass = newPasswordDesktop.state === 'new-password'
			&& newPasswordDesktop.title === 'Новый пароль'
			&& newPasswordDesktop.hasNonce
			&& newPasswordDesktop.hasResetKey
			&& newPasswordDesktop.hasResetLogin
			&& newPasswordDesktop.tipVisible
			&& newPasswordDesktop.overflow <= 1;
		checks.push({ page: 'recovery-new-password', width: 1440, pass: newPasswordDesktopPass });
		console.log(`${newPasswordDesktopPass ? 'PASS' : 'FAIL'} recovery new-password 1440px ${JSON.stringify(newPasswordDesktop)}`);
		if (capture) await screenshot('account-recovery-new-password-1440.png');

		await setViewport(390, 1100);
		const newPasswordMobile = await evaluate(`(() => ({
			state: document.querySelector('[data-recovery-state]')?.dataset.recoveryState || '',
			tipVisible: getComputedStyle(document.querySelector('.account-recovery__tip')).display !== 'none',
			overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
			wideControls: [...document.querySelectorAll('.account-recovery input, .account-recovery button')].filter((node) => node.getBoundingClientRect().right > innerWidth + 1).length,
		}))()`);
		const newPasswordMobilePass = newPasswordMobile.state === 'new-password'
			&& !newPasswordMobile.tipVisible
			&& newPasswordMobile.overflow <= 1
			&& newPasswordMobile.wideControls === 0;
		checks.push({ page: 'recovery-new-password', width: 390, pass: newPasswordMobilePass });
		console.log(`${newPasswordMobilePass ? 'PASS' : 'FAIL'} recovery new-password 390px ${JSON.stringify(newPasswordMobile)}`);
		if (capture) await screenshot('account-recovery-new-password-390.png');

		await setViewport(1440, 900);
		const resetLoaded = once('Page.loadEventFired');
		const resetSubmitted = await evaluate(`(() => {
			const first = document.querySelector('#password_1');
			const second = document.querySelector('#password_2');
			const submit = document.querySelector('.account-recovery button[type="submit"]');
			if (!first || !second || !submit) return false;
			first.value = 'Paper-Recovery-2026!';
			second.value = 'Paper-Recovery-2026!';
			first.dispatchEvent(new Event('input', { bubbles: true }));
			second.dispatchEvent(new Event('input', { bubbles: true }));
			submit.click();
			return true;
		})()`);
		if (resetSubmitted) await Promise.race([resetLoaded, delay(5000)]);
		await delay(350);
		const resetResult = await evaluate(`({
			state: document.querySelector('[data-recovery-state]')?.dataset.recoveryState || '',
			title: document.querySelector('.account-page__title')?.textContent.trim() || '',
			loggedIn: document.body.classList.contains('logged-in'),
			url: location.href,
		})`);
		const resetResultPass = resetSubmitted && resetResult.state === 'success' && resetResult.title === 'Пароль обновлён' && resetResult.loggedIn;
		checks.push({ page: 'recovery-reset-submit', width: 1440, pass: resetResultPass });
		console.log(`${resetResultPass ? 'PASS' : 'FAIL'} recovery valid reset submits through WooCommerce ${JSON.stringify(resetResult)}`);
		await command('Network.clearBrowserCookies');
	} else {
		console.log('SKIP recovery valid-key submission: set ITSOFT_RECOVERY_URL from setup-account-recovery-fixture.php');
	}

	await login();
	await navigate('/my-account/edit-address/');
	const addressRedirectPath = await evaluate('location.pathname');
	const addressRedirectPass = addressRedirectPath.includes('/my-account/edit-account');
	checks.push({ page: 'address-redirect', width: 1280, pass: addressRedirectPass, url: addressRedirectPath });
	console.log(`${addressRedirectPass ? 'PASS' : 'FAIL'} legacy address endpoint redirects to personal data url=${addressRedirectPath}`);

	await setViewport(1280, 1000);
	await navigate('/my-account/');
	const desktopLogoutTriggered = await evaluate(`(() => {
		const link = document.querySelector('a[data-account-logout]');
		if (!link) return false;
		link.click();
		return true;
	})()`);
	await delay(120);
	const desktopLogoutModal = await evaluate(`(() => {
		const modal = document.querySelector('[data-account-logout-dialog]');
		const confirm = modal?.querySelector('[data-account-logout-confirm]');
		return {
			loggedIn: document.body.classList.contains('logged-in'),
			hidden: modal?.hidden ?? true,
			open: modal?.classList.contains('is-open') || false,
			parentIsBody: modal?.parentElement === document.body,
			viewportCovered: modal ? modal.contains(document.elementFromPoint(8, 8)) : false,
			confirmHasNonce: /customer-logout|_wpnonce/.test(confirm?.href || ''),
			focusedStay: document.activeElement?.classList.contains('account-logout-modal__stay') || false,
		};
	})()`);
	const desktopLogoutPass = desktopLogoutTriggered
		&& desktopLogoutModal.loggedIn
		&& !desktopLogoutModal.hidden
		&& desktopLogoutModal.open
		&& desktopLogoutModal.parentIsBody
		&& desktopLogoutModal.viewportCovered
		&& desktopLogoutModal.confirmHasNonce
		&& desktopLogoutModal.focusedStay;
	checks.push({ page: 'logout-confirmation-desktop', width: 1280, pass: desktopLogoutPass });
	console.log(`${desktopLogoutPass ? 'PASS' : 'FAIL'} desktop logout requires confirmation ${JSON.stringify(desktopLogoutModal)}`);
	if (capture) await screenshot('account-logout-modal-desktop.png');
	await evaluate(`document.querySelector('.account-logout-modal__stay')?.click()`);
	await delay(80);
	const desktopCancelPass = await evaluate(`document.body.classList.contains('logged-in') && document.querySelector('[data-account-logout-dialog]')?.hidden === true`);
	checks.push({ page: 'logout-cancel-desktop', width: 1280, pass: desktopCancelPass });
	console.log(`${desktopCancelPass ? 'PASS' : 'FAIL'} cancelling logout keeps the account session`);

	await setViewport(393, 1000);
	await navigate('/my-account/');
	const mobileLogoutTriggered = await evaluate(`(() => {
		const select = document.querySelector('[data-account-nav-select]');
		const option = select ? [...select.options].find((item) => item.hasAttribute('data-account-logout-option')) : null;
		if (!select || !option) return false;
		select.value = option.value;
		select.dispatchEvent(new Event('change', { bubbles: true }));
		return true;
	})()`);
	await delay(120);
	const mobileLogoutModal = await evaluate(`(() => {
		const modal = document.querySelector('[data-account-logout-dialog]');
		return {
			loggedIn: document.body.classList.contains('logged-in'),
			hidden: modal?.hidden ?? true,
			open: modal?.classList.contains('is-open') || false,
			parentIsBody: modal?.parentElement === document.body,
			viewportCovered: modal ? modal.contains(document.elementFromPoint(8, 8)) : false,
			overflow: document.documentElement.scrollWidth - innerWidth,
		};
	})()`);
	const mobileLogoutPass = mobileLogoutTriggered
		&& mobileLogoutModal.loggedIn
		&& !mobileLogoutModal.hidden
		&& mobileLogoutModal.open
		&& mobileLogoutModal.parentIsBody
		&& mobileLogoutModal.viewportCovered
		&& mobileLogoutModal.overflow <= 1;
	checks.push({ page: 'logout-confirmation-mobile', width: 393, pass: mobileLogoutPass });
	console.log(`${mobileLogoutPass ? 'PASS' : 'FAIL'} mobile logout requires confirmation ${JSON.stringify(mobileLogoutModal)}`);
	if (capture) await screenshot('account-logout-modal-mobile.png');
	await evaluate(`document.querySelector('.account-logout-modal__stay')?.click()`);

	const cases = [
		{ path: '/my-account/', name: 'dashboard', widths: [393, 768, 1280] },
		{ path: '/my-account/orders/', name: 'orders', widths: [393, 1280, 1440] },
		{ path: '/my-account/licenses/', name: 'licenses', widths: [393, 1280, 1440] },
		{ path: '/my-account/edit-account/', name: 'profile', widths: [393, 1280] },
	];

	for (const testCase of cases) {
		for (const width of testCase.widths) {
			await setViewport(width, width < 600 ? 1500 : 1100);
			await navigate(testCase.path);
			const metrics = await evaluate(`(() => {
				const navLinks = [...document.querySelectorAll('.account-navigation a')]
					.filter((link) => link.getClientRects().length > 0);
				const navHeights = navLinks.map((link) => link.getBoundingClientRect().height);
				const accountNav = document.querySelector('.account-navigation')?.getBoundingClientRect();
				const sectionHead = document.querySelector('.account-section-head');
				const primaryPanel = sectionHead?.nextElementSibling?.getBoundingClientRect();
				const cart = document.querySelector('.user-nav__cart')?.getBoundingClientRect();
				const orders = document.querySelector('.user-nav__orders')?.getBoundingClientRect();
				const bothHeaderItemsVisible = cart?.width > 0 && orders?.width > 0;
				const brandImage = document.querySelector('.header-main__logo .brand-logo__image');
				const sidebar = document.querySelector('.account-shell__sidebar')?.getBoundingClientRect();
				const content = document.querySelector('.account-shell__content')?.getBoundingClientRect();
				const identity = document.querySelector('.account-identity')?.getBoundingClientRect();
				return {
					url: location.pathname,
					viewport: innerWidth,
					scrollWidth: document.documentElement.scrollWidth,
					hasShell: !!document.querySelector('.account-shell'),
					hasContent: !!document.querySelector('.account-shell__content'),
					hasMobileNav: getComputedStyle(document.querySelector('.account-navigation')).display !== 'none',
					navHeightSpread: navHeights.length ? Math.max(...navHeights) - Math.min(...navHeights) : 0,
					columnTopSpread: sidebar?.width > 0 && content?.width > 0 && innerWidth > 820 ? Math.abs(sidebar.top - content.top) : 0,
					headerItemTopSpread: bothHeaderItemsVisible ? Math.abs(cart.top - orders.top) : 0,
					sidebarContentOverlap: sidebar?.width > 0 && content?.width > 0 && innerWidth > 820 ? Math.max(0, sidebar.right - content.left) : 0,
					identityContentOverlap: identity?.width > 0 && content?.width > 0 && innerWidth > 820 ? Math.max(0, identity.right - content.left) : 0,
					profileHasIcon: Boolean(document.querySelector('.user-nav__login--active .user-nav__icon svg')),
					brandImage: Boolean(brandImage),
					brandAlt: brandImage?.getAttribute('alt')?.trim() || '',
					bodyFont: getComputedStyle(document.body).fontFamily,
					addressNavigationLinks: navLinks.filter((link) => link.href.includes('/edit-address')).length,
					physicalAddressCopy: /(адрес доставки|shipping address|billing address)/iu.test(document.body.innerText),
					decorativeIcons: document.querySelectorAll('.account-shell__help > span, .account-empty-state__icon, .account-form-card__icon, .account-address-card__icon, .account-stat__arrow, .account-license-card__fallback').length,
					navigationIconCount: document.querySelectorAll('.account-navigation__icon svg').length,
					navigationIconText: [...document.querySelectorAll('.account-navigation__icon')].map((node) => node.textContent.trim()).join(''),
					visibleNavigationArrows: [...document.querySelectorAll('.account-navigation__arrow')].filter((node) => getComputedStyle(node).display !== 'none').length,
					dashboardEditLabel: document.querySelector('.account-dashboard-card__edit')?.textContent.trim() || '',
					dashboardHasEmptyState: Boolean(document.querySelector('.account-dashboard-card__empty')),
					dashboardEmptyHasSvg: Boolean(document.querySelector('.account-dashboard-card__empty-mark svg')),
					pageTitle: document.querySelector('.account-page__title')?.textContent.trim() || '',
					pageTitleBefore: getComputedStyle(document.querySelector('.account-page__title'), '::before').content,
					profileDesktopTitleVisible: (() => {
						const node = document.querySelector('.account-form-card__desktop-title');
						return Boolean(node && getComputedStyle(node).display !== 'none');
					})(),
					profileMobileTitleVisible: (() => {
						const node = document.querySelector('.account-form-card__mobile-title');
						return Boolean(node && getComputedStyle(node).display !== 'none');
					})(),
				};
			})()`);
			const overflow = Math.max(0, metrics.scrollWidth - metrics.viewport);
			const pass = metrics.hasShell
				&& metrics.hasContent
				&& overflow <= 1
				&& (width > 820 || metrics.hasMobileNav)
				&& metrics.navHeightSpread <= 10
				&& metrics.columnTopSpread <= 1
				&& metrics.headerItemTopSpread <= 1
				&& metrics.sidebarContentOverlap <= 1
				&& metrics.identityContentOverlap <= 1
				&& metrics.profileHasIcon
				&& metrics.addressNavigationLinks === 0
				&& !metrics.physicalAddressCopy
				&& metrics.decorativeIcons === 0
				&& metrics.brandImage
				&& metrics.brandAlt.length > 0
				&& metrics.bodyFont.includes('Inter')
				&& metrics.navigationIconCount >= 5
				&& metrics.navigationIconText === ''
				&& (width > 820 || testCase.name !== 'dashboard' || metrics.visibleNavigationArrows >= 4)
				&& (testCase.name !== 'dashboard' || metrics.dashboardEditLabel === 'Изменить данные')
				&& (testCase.name !== 'dashboard' || !metrics.dashboardHasEmptyState || metrics.dashboardEmptyHasSvg)
				&& (testCase.name !== 'profile' || width <= 820 || (metrics.pageTitle === 'Личные данные' && metrics.profileDesktopTitleVisible && !metrics.profileMobileTitleVisible))
				&& (testCase.name !== 'profile' || width > 820 || (metrics.pageTitleBefore.includes('Профиль') && !metrics.profileDesktopTitleVisible && metrics.profileMobileTitleVisible));
			checks.push({ page: testCase.name, width, overflow, pass, url: metrics.url });
			console.log(`${pass ? 'PASS' : 'FAIL'} ${testCase.name} ${width}px overflow=${overflow}px alignment=${metrics.columnTopSpread}px url=${metrics.url}${pass ? '' : ` metrics=${JSON.stringify(metrics)}`}`);
			if (capture && (width === 393 || width === 1280)) await screenshot(`account-${testCase.name}-${width}.png`);
		}
	}

	await setViewport(393, 1200);
	await navigate('/my-account/edit-account/');
	const mobileProfileInitial = await evaluate(`(() => ({
		securityHidden: getComputedStyle(document.querySelector('.account-form-card--security')).display === 'none',
		displayNameHidden: getComputedStyle(document.querySelector('.account-profile-form__display-name')).display === 'none',
		saveVisible: getComputedStyle(document.querySelector('[name="save_account_details"]')).display !== 'none',
		backHasSvg: Boolean(document.querySelector('.account-navigation__profile-back svg')),
		breadcrumb: document.querySelector('.account-page__breadcrumb-current')?.textContent.trim() || '',
	}))()`);
	const mobileProfileInitialPass = mobileProfileInitial.securityHidden
		&& mobileProfileInitial.displayNameHidden
		&& mobileProfileInitial.saveVisible
		&& mobileProfileInitial.backHasSvg
		&& mobileProfileInitial.breadcrumb === 'Профиль';
	checks.push({ page: 'profile-mobile-initial', width: 393, pass: mobileProfileInitialPass });
	console.log(`${mobileProfileInitialPass ? 'PASS' : 'FAIL'} mobile profile initial state ${JSON.stringify(mobileProfileInitial)}`);

	const mobileProfileExpanded = await evaluate(`(() => {
		const button = document.querySelector('[data-profile-password-toggle]');
		button?.click();
		return {
			expanded: button?.getAttribute('aria-expanded') || '',
			securityVisible: getComputedStyle(document.querySelector('.account-form-card--security')).display !== 'none',
			focusedPassword: document.activeElement?.id === 'password_current',
		};
	})()`);
	const mobileProfileExpandedPass = mobileProfileExpanded.expanded === 'true'
		&& mobileProfileExpanded.securityVisible
		&& mobileProfileExpanded.focusedPassword;
	checks.push({ page: 'profile-mobile-password', width: 393, pass: mobileProfileExpandedPass });
	console.log(`${mobileProfileExpandedPass ? 'PASS' : 'FAIL'} mobile profile password disclosure ${JSON.stringify(mobileProfileExpanded)}`);
} finally {
	socket.close();
	const chromeExited = new Promise((resolveExit) => chrome.once('exit', resolveExit));
	chrome.kill();
	await Promise.race([chromeExited, delay(2000)]);
	for (let attempt = 0; attempt < 5; attempt += 1) {
		try {
			await rm(profileDir, { recursive: true, force: true });
			break;
		} catch (error) {
			if (attempt === 4 || error.code !== 'EBUSY') throw error;
			await delay(250);
		}
	}
}

if (checks.some((check) => !check.pass)) {
	process.exitCode = 1;
} else {
	console.log('\nAll account responsive checks passed.');
}
