import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';
const qaUser = process.env.ITSOFT_QA_USER || '';
const qaPassword = process.env.ITSOFT_QA_PASSWORD || '';
const emailMessageId = process.env.ITSOFT_EMAIL_MESSAGE_ID || '';
const expectedEmailKey = process.env.ITSOFT_EMAIL_EXPECTED_KEY || '';
const mailpitUrl = process.env.ITSOFT_MAILPIT_URL || 'http://127.0.0.1:8025';
const couponCode = process.env.ITSOFT_COUPON_CODE || '';
const keyOrderUrl = process.env.ITSOFT_ORDER_KEY_URL || '';
const requireFixtures = process.env.ITSOFT_REQUIRE_FIXTURES === '1';
const artifactDir = join(process.cwd(), 'artifacts', 'paper-redesign');
const profileDir = mkdtempSync(join(tmpdir(), 'itsoft-paper-'));
const failures = [];

if (!existsSync(chromePath)) throw new Error(`Chrome not found: ${chromePath}`);
mkdirSync(artifactDir, { recursive: true });

const chrome = spawn(chromePath, [
	'--headless=new',
	'--disable-gpu',
	'--no-sandbox',
	'--hide-scrollbars',
	'--no-first-run',
	'--no-default-browser-check',
	'--remote-debugging-port=0',
	`--user-data-dir=${profileDir}`,
	'about:blank',
], { stdio: 'ignore', windowsHide: true });

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function waitForPort() {
	const portFile = join(profileDir, 'DevToolsActivePort');
	for (let attempt = 0; attempt < 120; attempt += 1) {
		if (existsSync(portFile)) {
			const [port] = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
			if (port) return Number(port);
		}
		if (chrome.exitCode !== null) throw new Error(`Chrome exited with ${chrome.exitCode}`);
		await delay(100);
	}
	throw new Error('Chrome DevTools endpoint did not become ready.');
}

class Client {
	constructor(url) {
		this.socket = new WebSocket(url);
		this.id = 0;
		this.pending = new Map();
		this.events = new Map();
	}

	async connect() {
		await new Promise((resolve, reject) => {
			this.socket.addEventListener('open', resolve, { once: true });
			this.socket.addEventListener('error', reject, { once: true });
		});
		this.socket.addEventListener('message', ({ data }) => {
			const message = JSON.parse(data);
			if (message.id && this.pending.has(message.id)) {
				const pending = this.pending.get(message.id);
				this.pending.delete(message.id);
				message.error ? pending.reject(new Error(message.error.message)) : pending.resolve(message.result);
				return;
			}
			if (message.method && this.events.has(message.method)) {
				this.events.get(message.method).splice(0).forEach((listener) => listener(message.params));
			}
		});
	}

	send(method, params = {}) {
		const id = ++this.id;
		return new Promise((resolve, reject) => {
			this.pending.set(id, { resolve, reject });
			this.socket.send(JSON.stringify({ id, method, params }));
		});
	}

	once(method) {
		return new Promise((resolve) => {
			if (!this.events.has(method)) this.events.set(method, []);
			this.events.get(method).push(resolve);
		});
	}

	close() {
		this.socket.close();
	}
}

function assert(label, result, details = '') {
	if (result) {
		console.log(`PASS ${label}`);
		return;
	}
	failures.push(label);
	console.error(`FAIL ${label}${details ? `: ${details}` : ''}`);
}

let client;

try {
	const port = await waitForPort();
	const response = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
	const target = await response.json();
	client = new Client(target.webSocketDebuggerUrl);
	await client.connect();
	await client.send('Page.enable');
	await client.send('Runtime.enable');
	assert(
		'required local acceptance fixtures are configured',
		!requireFixtures || (
			qaUser && qaPassword && emailMessageId && expectedEmailKey && couponCode && keyOrderUrl
			&& process.env.ITSOFT_ORDER_WAITING_URL
			&& process.env.ITSOFT_ORDER_FAILED_URL
			&& process.env.ITSOFT_ORDER_PAID_URL
		),
	);

	const evaluate = async (expression) => {
		const result = await client.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
		if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Browser evaluation failed');
		return result.result.value;
	};

	const navigate = async (width, height, path = '/') => {
		await client.send('Emulation.setDeviceMetricsOverride', {
			width,
			height,
			deviceScaleFactor: 1,
			mobile: width <= 575,
		});
		const loaded = client.once('Page.loadEventFired');
		await client.send('Page.navigate', { url: new URL(path, baseUrl).toString() });
		await loaded;
		await delay(900);
	};

	const capture = async (name) => {
		const result = await client.send('Page.captureScreenshot', {
			format: 'png',
			captureBeyondViewport: true,
			fromSurface: true,
		});
		writeFileSync(join(artifactDir, name), Buffer.from(result.data, 'base64'));
	};

	await navigate(1440, 1000);
	const desktop = await evaluate(`(() => {
		const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect();
		const categories = [...document.querySelectorAll('.shop-cats__item')];
		const root = getComputedStyle(document.documentElement);
		return {
			paperCss: [...document.styleSheets].some((sheet) => sheet.href?.includes('paper-redesign.css')),
			overflow: document.documentElement.scrollWidth - innerWidth,
			headerHeight: Math.round(rect('.header-main')?.height || 0),
			primaryVisible: getComputedStyle(document.querySelector('.header-primary')).display !== 'none',
			headerOrder: [...document.querySelector('.header-main__row').children].map((node) => node.className),
			heroHeight: Math.round(rect('.home-hero__grid')?.height || 0),
			heroTitle: document.querySelector('.home-hero__title')?.innerText.trim(),
			envelope: Boolean(document.querySelector('.license-envelope')),
			categoryCount: categories.length,
			categoryColumns: getComputedStyle(document.querySelector('.shop-cats__list')).gridTemplateColumns.split(' ').length,
			firstCategoryWidth: Math.round(categories[0]?.getBoundingClientRect().width || 0),
			fifthCategoryWidth: Math.round(categories[4]?.getBoundingClientRect().width || 0),
			footerColumns: document.querySelectorAll('.footer__grid > .footer__col').length,
			popularColumns: getComputedStyle(document.querySelector('.popular-products:not(.recommend-products) .products-block__grid')).gridTemplateColumns.split(' ').length,
			popularCount: document.querySelectorAll('.popular-products:not(.recommend-products) .catalog-card').length,
			primary: root.getPropertyValue('--itsoft-primary').trim(),
			container: root.getPropertyValue('--itsoft-container').trim(),
		};
	})()`);
	assert('desktop loads the Paper component layer', desktop.paperCss, JSON.stringify(desktop));
	assert('desktop has no horizontal overflow', desktop.overflow <= 1, `${desktop.overflow}px`);
	assert('desktop header matches the 104px Paper shell', desktop.headerHeight === 104, JSON.stringify(desktop));
	assert('desktop primary navigation is visible', desktop.primaryVisible, JSON.stringify(desktop));
	assert('desktop hero matches Paper height and content', desktop.heroHeight === 796 && desktop.envelope && desktop.heroTitle.includes('без переплат'), JSON.stringify(desktop));
	assert('desktop categories use the 12-column Paper grid', desktop.categoryCount >= 7 && desktop.categoryColumns === 12 && desktop.fifthCategoryWidth > desktop.firstCategoryWidth, JSON.stringify(desktop));
	assert('desktop footer preserves all navigation groups', desktop.footerColumns === 4, JSON.stringify(desktop));
	assert('desktop popular products follow the three-card Paper composition', desktop.popularColumns === 3 && desktop.popularCount === 3, JSON.stringify(desktop));
	assert('Paper tokens are active', desktop.primary === '#7045e8' && desktop.container === '1280px', JSON.stringify(desktop));
	await capture('home-1440.png');

	await evaluate(`document.querySelector('.header-help__toggle')?.click()`);
	const helpOpen = await evaluate(`document.querySelector('.header-help')?.classList.contains('is-open') && document.querySelector('.header-help__toggle')?.getAttribute('aria-expanded') === 'true'`);
	assert('help menu opens with accessible state', helpOpen);
	await capture('home-1440-help-menu.png');
	await evaluate(`document.querySelector('.header-help__toggle')?.click()`);
	await evaluate(`document.querySelector('.catalog-btn')?.click()`);
	await delay(100);
	const catalogMenu = await evaluate(`(() => {
		const menu = document.querySelector('.catalog__nav');
		const rect = menu?.getBoundingClientRect();
		return {
			open: menu?.classList.contains('active'),
			inside: rect && rect.left >= 0 && rect.right <= innerWidth,
			parents: document.querySelectorAll('.catalog-nav__parent-item').length,
			expanded: document.querySelectorAll('.catalog-nav__toggle-btn[aria-expanded="true"]').length,
		};
	})()`);
	assert('desktop catalogue menu opens inside the viewport', catalogMenu.open && catalogMenu.inside && catalogMenu.parents >= 6, JSON.stringify(catalogMenu));
	await capture('home-1440-catalog-menu.png');
	await evaluate(`document.querySelector('.catalog-nav__toggle-btn')?.click()`);
	await delay(100);
	const catalogueBranch = await evaluate(`Boolean(document.querySelector('.catalog-nav__toggle-btn[aria-expanded="true"]'))`);
	assert('desktop catalogue branch expands without navigation', catalogueBranch);
	await capture('home-1440-catalog-office.png');
	await evaluate(`document.querySelector('[data-catalog-close]')?.click()`);

	await evaluate(`document.querySelector('.header-main__search .search__mobile-button')?.click()`);
	await delay(100);
	await evaluate(`(() => {
		const input = document.querySelector('.header-main__search input[name="s"]');
		if (!input) return;
		input.value = 'Windows';
		input.focus();
		input.dispatchEvent(new Event('input', { bubbles: true }));
	})()`);
	await delay(350);
	const desktopSuggestions = await evaluate(`(() => ({
		open: document.querySelector('.search-suggestions')?.classList.contains('search-suggestions--open'),
		products: document.querySelectorAll('.search-suggestions__product').length,
		expanded: document.querySelector('.header-main__search input[name="s"]')?.getAttribute('aria-expanded'),
	}))()`);
	assert('desktop product search opens accessible suggestions', desktopSuggestions.open && desktopSuggestions.products >= 1 && desktopSuggestions.expanded === 'true', JSON.stringify(desktopSuggestions));
	await capture('home-1440-search-suggestions.png');

	await navigate(390, 844);
	const mobile = await evaluate(`(() => {
		const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect();
		const actions = ['.mobile-nav__burger', '.search__mobile-button', '.user-nav__login', '.user-nav__cart'].map(rect);
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			headerHeight: Math.round(rect('.header-main')?.height || 0),
			heroDisplay: getComputedStyle(document.querySelector('.home-hero')).display,
			heroHeight: Math.round(rect('.home-hero__grid')?.height || 0),
			categoryColumns: getComputedStyle(document.querySelector('.shop-cats__list')).gridTemplateColumns.split(' ').length,
			actions: actions.map((item) => item && ({ width: Math.round(item.width), height: Math.round(item.height), top: Math.round(item.top) })),
			labelsHidden: [...document.querySelectorAll('.search__label, .user-nav__text')].every((node) => getComputedStyle(node).display === 'none'),
			userOrder: [...document.querySelectorAll('.header-main__user .user-nav__item')].map((node) => getComputedStyle(node).order),
			userBorders: [...document.querySelectorAll('.header-main__user .user-nav__item')].map((node) => getComputedStyle(node).borderTopWidth),
			popularDisplay: getComputedStyle(document.querySelector('.popular-products:not(.recommend-products) .products-block__grid')).display,
			popularCardWidth: Math.round(rect('.popular-products:not(.recommend-products) .catalog-card')?.width || 0),
			articleDisplay: getComputedStyle(document.querySelector('.useful-articles__list')).display,
			articleWidth: Math.round(rect('.useful-articles__list .item-posts__item')?.width || 0),
		};
	})()`);
	assert('mobile has no horizontal overflow', mobile.overflow <= 1, `${mobile.overflow}px`);
	assert('mobile header matches the 64px Paper shell', mobile.headerHeight === 64, JSON.stringify(mobile));
	assert('mobile header actions share 44px targets and one baseline', mobile.actions.every((item) => item?.width === 44 && item?.height === 44 && item.top === mobile.actions[0].top), JSON.stringify(mobile));
	assert('mobile labels collapse to icons', mobile.labelsHidden, JSON.stringify(mobile));
	assert('mobile account and cart follow the Paper order without button boxes', mobile.userOrder.join(',') === '1,2' && mobile.userBorders.every((value) => value === '0px'), JSON.stringify(mobile));
	assert('mobile Paper hero remains visible', mobile.heroDisplay !== 'none' && mobile.heroHeight === 526, JSON.stringify(mobile));
	assert('mobile categories use two columns', mobile.categoryColumns === 2, JSON.stringify(mobile));
	assert('mobile products use the Paper horizontal rail', mobile.popularDisplay === 'flex' && mobile.popularCardWidth === 292, JSON.stringify(mobile));
	assert('mobile articles use the Paper horizontal rail', mobile.articleDisplay === 'flex' && mobile.articleWidth === 282, JSON.stringify(mobile));
	await capture('home-390.png');

	await evaluate(`document.querySelector('.header-main__search .search__mobile-button')?.click()`);
	await delay(100);
	const mobileSearch = await evaluate(`(() => {
		const form = document.querySelector('.header-main__search');
		const box = form?.getBoundingClientRect();
		return {
			active: form?.classList.contains('active'),
			left: Math.round(box?.left || 0),
			right: Math.round(innerWidth - (box?.right || innerWidth)),
			overflow: document.documentElement.scrollWidth - innerWidth,
		};
	})()`);
	assert('mobile search opens inside the viewport', mobileSearch.active && mobileSearch.left >= 20 && mobileSearch.right >= 20 && mobileSearch.overflow <= 1, JSON.stringify(mobileSearch));
	await capture('home-390-search.png');
	await evaluate(`(() => {
		const input = document.querySelector('.header-main__search input[name="s"]');
		if (!input) return;
		input.value = 'Windows';
		input.dispatchEvent(new Event('input', { bubbles: true }));
	})()`);
	await delay(350);
	const mobileSuggestions = await evaluate(`(() => ({
		open: document.querySelector('.search-suggestions')?.classList.contains('search-suggestions--open'),
		products: document.querySelectorAll('.search-suggestions__product').length,
		overflow: document.documentElement.scrollWidth - innerWidth,
	}))()`);
	assert('mobile search suggestions stay inside the viewport', mobileSuggestions.open && mobileSuggestions.products >= 1 && mobileSuggestions.overflow <= 1, JSON.stringify(mobileSuggestions));
	await capture('home-390-search-suggestions.png');
	await evaluate(`document.querySelector('.search__mobile-close')?.click()`);
	await evaluate(`document.querySelector('.mobile-nav__burger')?.click()`);
	await delay(100);
	const mobileMenu = await evaluate(`(() => ({
		open: document.querySelector('.catalog__nav')?.classList.contains('active'),
		parents: document.querySelectorAll('.catalog-nav__parent-item').length,
		overflow: document.documentElement.scrollWidth - innerWidth,
	}))()`);
	assert('mobile catalogue drawer opens without horizontal overflow', mobileMenu.open && mobileMenu.parents >= 6 && mobileMenu.overflow <= 1, JSON.stringify(mobileMenu));
	await capture('home-390-catalog-menu.png');
	await evaluate(`document.querySelector('.catalog-nav__toggle-btn')?.click()`);
	await delay(100);
	const mobileBranch = await evaluate(`(() => ({
		open: Boolean(document.querySelector('.catalog-nav__parent-item.open .catalog-nav__children-panel')),
		back: Boolean(document.querySelector('.catalog-nav__parent-item.open .catalog-nav__mobile-back')),
		overflow: document.documentElement.scrollWidth - innerWidth,
	}))()`);
	assert('mobile catalogue branch opens in place with a back action', mobileBranch.open && mobileBranch.back && mobileBranch.overflow <= 1, JSON.stringify(mobileBranch));
	await capture('home-390-catalog-office.png');

	await navigate(1440, 1000, '/shop/');
	const desktopShop = await evaluate(`(() => {
		const layout = document.querySelector('.catalog--shop .catalog__layout');
		const grid = document.querySelector('.catalog-grid__list');
		const sidebar = document.querySelector('.catalog-sidebar');
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			title: document.querySelector('.catalog__title')?.innerText.trim(),
			layoutColumns: layout ? getComputedStyle(layout).gridTemplateColumns.split(' ').length : 0,
			sidebarWidth: Math.round(sidebar?.getBoundingClientRect().width || 0),
			categoryRows: document.querySelectorAll('.catalog-tree > .catalog-tree__item').length,
			productColumns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
			cardCount: document.querySelectorAll('.catalog-grid__list .catalog-card').length,
		};
	})()`);
	assert('desktop shop follows the Paper sidebar catalogue composition', desktopShop.title === 'Каталог лицензионного ПО' && desktopShop.layoutColumns === 2 && desktopShop.sidebarWidth === 256 && desktopShop.categoryRows >= 6, JSON.stringify(desktopShop));
	assert('desktop shop keeps four real product columns without overflow', desktopShop.productColumns === 4 && desktopShop.cardCount >= 8 && desktopShop.overflow <= 1, JSON.stringify(desktopShop));
	await capture('catalog-shop-1440.png');
	await evaluate(`document.querySelector('.catalog-sort__button')?.click()`);
	await delay(100);
	const desktopSort = await evaluate(`(() => ({
		open: document.querySelector('.catalog-filters__ordering')?.classList.contains('is-open'),
		visible: !document.querySelector('.catalog-sort__menu')?.hidden,
		labels: [...document.querySelectorAll('.catalog-sort__option')].map((option) => option.innerText.trim()),
		overflow: document.documentElement.scrollWidth - innerWidth,
	}))()`);
	assert('desktop sorting opens with the Paper option labels', desktopSort.open && desktopSort.visible && desktopSort.labels.includes('Рекомендуемые') && desktopSort.labels.includes('Сначала дешевле') && desktopSort.overflow <= 1, JSON.stringify(desktopSort));
	await capture('catalog-shop-sort-1440.png');

	await navigate(390, 844, '/shop/');
	const mobileShop = await evaluate(`(() => {
		const grid = document.querySelector('.catalog-grid__list');
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			productColumns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
			sidebarToggle: Boolean(document.querySelector('.catalog-sidebar__toggle')),
			sidebarClosed: !document.querySelector('.catalog-sidebar')?.classList.contains('catalog-sidebar--open'),
			cardCount: document.querySelectorAll('.catalog-grid__list .catalog-card').length,
		};
	})()`);
	assert('mobile shop uses the Paper two-column cards and collapsed categories', mobileShop.productColumns === 2 && mobileShop.sidebarToggle && mobileShop.sidebarClosed && mobileShop.cardCount >= 8 && mobileShop.overflow <= 1, JSON.stringify(mobileShop));
	await capture('catalog-shop-390.png');
	await evaluate(`document.querySelector('.catalog-sort__button')?.click()`);
	await delay(100);
	const mobileSort = await evaluate(`(() => {
		const menu = document.querySelector('.catalog-sort__menu');
		const rect = menu?.getBoundingClientRect();
		return {
			open: !menu?.hidden,
			fixed: menu ? getComputedStyle(menu).position === 'fixed' : false,
			fits: Boolean(rect && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight + 1),
			title: document.querySelector('.catalog-sort__sheet-header strong')?.innerText.trim(),
			overflow: document.documentElement.scrollWidth - innerWidth,
		};
	})()`);
	assert('mobile sorting opens as the Paper bottom sheet', mobileSort.open && mobileSort.fixed && mobileSort.fits && mobileSort.title === 'Сортировка' && mobileSort.overflow <= 1, JSON.stringify(mobileSort));
	await capture('catalog-shop-sort-390.png');
	await evaluate(`document.querySelector('.catalog-sort__close')?.click()`);

	await navigate(1440, 1000, '/product-category/microsoft-office/');
	const desktopCatalog = await evaluate(`(() => {
		const cards = [...document.querySelectorAll('.catalog-grid__list .catalog-card')];
		const tiles = [...document.querySelectorAll('.catalog-category-tile')];
		const grid = document.querySelector('.catalog-grid__list');
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			title: document.querySelector('.catalog__title')?.innerText.trim(),
			sidebar: Boolean(document.querySelector('.catalog__sidebar')),
			tileCount: tiles.length,
			activeTiles: tiles.filter((tile) => tile.getAttribute('aria-current') === 'page').length,
			versionCount: document.querySelectorAll('.catalog-version-chip').length,
			columns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
			cardCount: cards.length,
			searchHidden: getComputedStyle(document.querySelector('.catalog-filters__search')).display === 'none',
			sortButton: Boolean(document.querySelector('.catalog-sort__button, .catalog-filters__ordering select')),
		};
	})()`);
	assert('desktop catalog uses the Paper category rail', desktopCatalog.tileCount >= 6 && desktopCatalog.activeTiles === 1 && desktopCatalog.versionCount >= 1 && !desktopCatalog.sidebar, JSON.stringify(desktopCatalog));
	assert('desktop catalog uses four product columns', desktopCatalog.columns === 4 && desktopCatalog.cardCount >= 1, JSON.stringify(desktopCatalog));
	assert('desktop Office catalog follows the Paper filter controls', desktopCatalog.searchHidden && desktopCatalog.sortButton, JSON.stringify(desktopCatalog));
	assert('desktop catalog has no horizontal overflow', desktopCatalog.overflow <= 1, `${desktopCatalog.overflow}px`);
	await capture('catalog-office-1440.png');

	await navigate(390, 844, '/product-category/microsoft-office/');
	const mobileCatalog = await evaluate(`(() => {
		const rail = document.querySelector('.catalog-categories__rail');
		const grid = document.querySelector('.catalog-grid__list');
		const firstTile = document.querySelector('.catalog-category-tile');
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			columns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
			railDisplay: rail ? getComputedStyle(rail).display : '',
			railScrollable: rail ? rail.scrollWidth > rail.clientWidth : false,
			tileWidth: Math.round(firstTile?.getBoundingClientRect().width || 0),
			searchWidth: Math.round(document.querySelector('.catalog-filters__search')?.getBoundingClientRect().width || 0),
			viewport: innerWidth,
		};
	})()`);
	assert('mobile catalog uses a one-column product list', mobileCatalog.columns === 1, JSON.stringify(mobileCatalog));
	assert('mobile catalog category rail is compact and scrollable', mobileCatalog.railDisplay === 'flex' && mobileCatalog.railScrollable && mobileCatalog.tileWidth > 70 && mobileCatalog.tileWidth < 160, JSON.stringify(mobileCatalog));
	assert('mobile catalog search fits the viewport', mobileCatalog.searchWidth > 0 && mobileCatalog.searchWidth <= mobileCatalog.viewport - 40 && mobileCatalog.overflow <= 1, JSON.stringify(mobileCatalog));
	await capture('catalog-office-390.png');

	for (const [name, path, expectedTitle, empty] of [
		['catalog-windows', '/product-category/microsoft-windows/', 'Microsoft Windows', false],
		['catalog-microsoft-365-empty', '/product-category/microsoft-office/microsoft-365/', 'Microsoft 365', true],
		['catalog-sql-empty', '/product-category/microsoft-sql-server/', 'Microsoft SQL Server', true],
	]) {
		await navigate(1440, 1000, path);
		const desktopState = await evaluate(`(() => ({
			overflow: document.documentElement.scrollWidth - innerWidth,
			title: document.querySelector('.catalog__title')?.innerText.trim(),
			cards: document.querySelectorAll('.catalog-grid__list .catalog-card').length,
			empty: Boolean(document.querySelector('.catalog-empty')),
			versions: document.querySelectorAll('.catalog-version-chip').length,
		}))()`);
		assert(`${name} desktop preserves its Paper catalogue state`, desktopState.title === expectedTitle && (empty ? desktopState.empty && desktopState.cards === 0 : !desktopState.empty && desktopState.cards >= 1) && desktopState.overflow <= 1, JSON.stringify(desktopState));
		await capture(`${name}-1440.png`);

		await navigate(390, 844, path);
		const mobileState = await evaluate(`(() => ({
			overflow: document.documentElement.scrollWidth - innerWidth,
			title: document.querySelector('.catalog__title')?.innerText.trim(),
			cards: document.querySelectorAll('.catalog-grid__list .catalog-card').length,
			empty: Boolean(document.querySelector('.catalog-empty')),
			controlsFit: [...document.querySelectorAll('.catalog a, .catalog button, .catalog input')].filter((node) => !node.closest('.catalog-categories__rail, .catalog-categories__versions')).every((node) => {
				const rect = node.getBoundingClientRect();
				return rect.width === 0 || (rect.left >= -1 && rect.right <= innerWidth + 1);
			}),
		}))()`);
		assert(`${name} mobile fits the Paper state without overflow`, mobileState.title === expectedTitle && (empty ? mobileState.empty && mobileState.cards === 0 : mobileState.cards >= 1) && mobileState.controlsFit && mobileState.overflow <= 1, JSON.stringify(mobileState));
		await capture(`${name}-390.png`);
	}

	await navigate(1440, 1000, '/product/microsoft-office-2024-ltsc-professional-plus/');
	const desktopProduct = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.product-page')),
		sideBySide: (() => {
			const image = document.querySelector('.product-images')?.getBoundingClientRect();
			const details = document.querySelector('.product-details')?.getBoundingClientRect();
			return Boolean(image && details && details.left >= image.right - 1);
		})(),
		imageHeight: Math.round(document.querySelector('.product-images')?.getBoundingClientRect().height || 0),
		title: document.querySelector('.product-title')?.innerText.trim(),
		primaryAction: Boolean(document.querySelector('.product-purchase__actions .cart__btn')),
		secondaryAction: Boolean(document.querySelector('.product-purchase__checkout')),
		activeFaqColor: (() => {
			const text = document.querySelector('.product-extra__faq-item.active .product-extra__faq-question-text');
			return text ? getComputedStyle(text).color : '';
		})(),
		visibleUpsells: [...document.querySelectorAll('.product-upsells-grid > .catalog-card')].filter((card) => getComputedStyle(card).display !== 'none').length,
	}))()`);
	assert('desktop product preserves the Paper two-column purchase flow', desktopProduct.page && desktopProduct.sideBySide && desktopProduct.imageHeight >= 400 && desktopProduct.primaryAction && desktopProduct.secondaryAction, JSON.stringify(desktopProduct));
	assert('desktop product keeps the real WooCommerce title and no overflow', desktopProduct.title?.includes('Office 2024') && desktopProduct.overflow <= 1, JSON.stringify(desktopProduct));
	assert('desktop product keeps readable FAQ and exactly three related cards', desktopProduct.activeFaqColor === 'rgb(33, 25, 54)' && desktopProduct.visibleUpsells === 3, JSON.stringify(desktopProduct));
	await evaluate(`window.scrollTo(0, document.documentElement.scrollHeight)`);
	await delay(150);
	await evaluate(`window.scrollTo(0, 0)`);
	await capture('product-simple-1440.png');

	await navigate(390, 844, '/product/microsoft-office-2024-ltsc-professional-plus/');
	const mobileProduct = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		stacked: (() => {
			const image = document.querySelector('.product-images')?.getBoundingClientRect();
			const details = document.querySelector('.product-details')?.getBoundingClientRect();
			return Boolean(image && details && details.top >= image.bottom - 1);
		})(),
		actionsFit: [...document.querySelectorAll('.product-purchase__actions button')].every((button) => {
			const rect = button.getBoundingClientRect();
			return rect.left >= 0 && rect.right <= innerWidth;
		}),
		actionGap: (() => {
			const primary = document.querySelector('.product-purchase__actions .cart__btn')?.getBoundingClientRect();
			const secondary = document.querySelector('.product-purchase__checkout')?.getBoundingClientRect();
			return primary && secondary ? Math.round(secondary.top - primary.bottom) : 999;
		})(),
		compactTags: [...document.querySelectorAll('.product-extra__resources .product-extra__tag')].every((tag) => tag.getBoundingClientRect().height <= 30),
		visibleUpsells: [...document.querySelectorAll('.product-upsells-grid > .catalog-card')].filter((card) => getComputedStyle(card).display !== 'none').length,
		stickyHidden: getComputedStyle(document.querySelector('.product-sticky-buy')).display === 'none',
	}))()`);
	assert('mobile product stacks cleanly with native actions', mobileProduct.stacked && mobileProduct.actionsFit && mobileProduct.actionGap <= 16 && mobileProduct.stickyHidden && mobileProduct.overflow <= 1, JSON.stringify(mobileProduct));
	assert('mobile product keeps compact package tags and exactly three related cards', mobileProduct.compactTags && mobileProduct.visibleUpsells === 3, JSON.stringify(mobileProduct));
	await evaluate(`window.scrollTo(0, document.documentElement.scrollHeight)`);
	await delay(150);
	await evaluate(`window.scrollTo(0, 0)`);
	await capture('product-simple-390.png');

	await navigate(1440, 1000, '/product/microsoft-office-2021-professional-plus/');
	const variableProduct = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		options: document.querySelectorAll('.options__item').length,
		active: document.querySelectorAll('.options__item.option_active').length,
		primaryDisabled: Boolean(document.querySelector('.product-purchase__actions .cart__btn')?.disabled),
		secondaryDisabled: Boolean(document.querySelector('.product-purchase__checkout')?.disabled),
	}))()`);
	assert('variable product starts in the unselected Paper state', variableProduct.options >= 2 && variableProduct.active === 0 && variableProduct.primaryDisabled && variableProduct.secondaryDisabled && variableProduct.overflow <= 1, JSON.stringify(variableProduct));
	await capture('product-variable-empty-1440.png');
	await evaluate(`document.querySelector('.options__item')?.click()`);
	await delay(200);
	const selectedVariableProduct = await evaluate(`(() => ({
		active: document.querySelectorAll('.options__item.option_active').length,
		primaryDisabled: Boolean(document.querySelector('.product-purchase__actions .cart__btn')?.disabled),
		price: document.querySelector('.prices__current')?.innerText.trim(),
	}))()`);
	assert('variable product enables purchasing after a variation is selected', selectedVariableProduct.active === 1 && !selectedVariableProduct.primaryDisabled && Boolean(selectedVariableProduct.price), JSON.stringify(selectedVariableProduct));
	await capture('product-variable-selected-1440.png');

	await navigate(390, 844, '/product/microsoft-office-2021-professional-plus/');
	const mobileVariable = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		options: document.querySelectorAll('.options__item').length,
		active: document.querySelectorAll('.options__item.option_active').length,
		primaryDisabled: Boolean(document.querySelector('.product-purchase__actions .cart__btn')?.disabled),
	}))()`);
	assert('mobile variable product preserves the unselected state', mobileVariable.options >= 2 && mobileVariable.active === 0 && mobileVariable.primaryDisabled && mobileVariable.overflow <= 1, JSON.stringify(mobileVariable));
	await capture('product-variable-empty-390.png');
	await evaluate(`document.querySelector('.options__item')?.click()`);
	await delay(200);
	const mobileVariableSelected = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		active: document.querySelectorAll('.options__item.option_active').length,
		primaryDisabled: Boolean(document.querySelector('.product-purchase__actions .cart__btn')?.disabled),
	}))()`);
	assert('mobile variable product enables purchasing after selection', mobileVariableSelected.active === 1 && !mobileVariableSelected.primaryDisabled && mobileVariableSelected.overflow <= 1, JSON.stringify(mobileVariableSelected));
	await capture('product-variable-selected-390.png');

	await navigate(1440, 1000, '/cart/');
	const emptyCart = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.cart-page--empty')),
		emptyState: Boolean(document.querySelector('.cart-empty-state, .woocommerce-info')),
		catalogAction: Boolean(document.querySelector('a[href*="/shop"]')),
	}))()`);
	assert('desktop empty cart preserves the Paper empty state', emptyCart.page && emptyCart.emptyState && emptyCart.catalogAction && emptyCart.overflow <= 1, JSON.stringify(emptyCart));
	await capture('cart-empty-1440.png');

	await navigate(390, 844, '/cart/');
	const emptyCartMobile = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.cart-page--empty')),
		emptyState: Boolean(document.querySelector('.cart-empty-state, .woocommerce-info')),
	}))()`);
	assert('mobile empty cart fits the Paper empty state', emptyCartMobile.page && emptyCartMobile.emptyState && emptyCartMobile.overflow <= 1, JSON.stringify(emptyCartMobile));
	await capture('cart-empty-390.png');

	await navigate(1440, 1000, '/checkout/?add-to-cart=362');
	await navigate(1440, 1000, '/cart/');
	const desktopCart = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.cart-page')),
		form: Boolean(document.querySelector('.woocommerce-cart-form')),
		totals: Boolean(document.querySelector('.cart_totals')),
		coupon: Boolean(document.querySelector('.coupon')),
		checkout: Boolean(document.querySelector('.checkout-button')),
		updateVisible: (() => {
			const button = document.querySelector('[name="update_cart"]');
			return Boolean(button) && getComputedStyle(button).display !== 'none';
		})(),
	}))()`);
	assert('desktop cart preserves WooCommerce controls in the Paper shell', desktopCart.page && desktopCart.form && desktopCart.totals && desktopCart.coupon && desktopCart.checkout, JSON.stringify(desktopCart));
	assert('desktop cart hides the redundant manual update action', !desktopCart.updateVisible, JSON.stringify(desktopCart));
	assert('desktop cart has no horizontal overflow', desktopCart.overflow <= 1, `${desktopCart.overflow}px`);
	await capture('cart-1440.png');

	await navigate(390, 844, '/cart/');
	const mobileCart = await evaluate(`(() => {
		const coupon = document.querySelector('.coupon');
		const input = coupon?.querySelector('#coupon_code');
		const button = coupon?.querySelector('.button');
		const couponRect = coupon?.getBoundingClientRect();
		const inputRect = input?.getBoundingClientRect();
		const buttonRect = button?.getBoundingClientRect();
		const quantityRect = document.querySelector('.paper-cart__quantity')?.getBoundingClientRect();
		const removeRect = document.querySelector('.paper-cart__remove')?.getBoundingClientRect();
		const totalTitle = document.querySelector('.cart_totals h2');
		const subtotal = document.querySelector('.cart_totals .cart-subtotal');
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			page: Boolean(document.querySelector('.cart-page')),
			couponFits: Boolean(couponRect && inputRect && buttonRect) && inputRect.left >= couponRect.left && buttonRect.right <= couponRect.right + 1,
			checkoutHeight: Math.round(document.querySelector('.checkout-button')?.getBoundingClientRect().height || 0),
			catalogHidden: getComputedStyle(document.querySelector('.cart-page__catalog-link')).display === 'none',
			removeBelowQuantity: Boolean(quantityRect && removeRect) && removeRect.top >= quantityRect.bottom - 1,
			totalCompact: getComputedStyle(totalTitle).display === 'none' && getComputedStyle(subtotal).display === 'none',
			benefitRows: [...document.querySelectorAll('.cart-benefits__item')].filter((item) => getComputedStyle(item).display !== 'none').length,
		};
	})()`);
	assert('mobile cart coupon and checkout controls fit the viewport', mobileCart.page && mobileCart.couponFits && mobileCart.checkoutHeight >= 44 && mobileCart.overflow <= 1, JSON.stringify(mobileCart));
	assert('mobile cart follows the compact Paper composition', mobileCart.catalogHidden && mobileCart.removeBelowQuantity && mobileCart.totalCompact && mobileCart.benefitRows === 2, JSON.stringify(mobileCart));
	await capture('cart-390.png');

	await navigate(1440, 1000, '/checkout/');
	const desktopCheckout = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.checkout-page')),
		form: Boolean(document.querySelector('form.checkout, .wc-block-checkout')),
		progress: document.querySelectorAll('.cart-steps__item').length,
		payment: Boolean(document.querySelector('#payment, .wc-block-checkout__payment-method')),
		paymentRadio: (() => {
			const input = document.querySelector('#payment ul.payment_methods input[type="radio"]');
			if (!input) return false;
			const style = getComputedStyle(input);
			const rect = input.getBoundingClientRect();
			return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width >= 17 && rect.height >= 17;
		})(),
	}))()`);
	assert('desktop checkout preserves form, progress and a visible payment choice', desktopCheckout.page && desktopCheckout.form && desktopCheckout.progress >= 3 && desktopCheckout.payment && desktopCheckout.paymentRadio, JSON.stringify(desktopCheckout));
	assert('desktop checkout has no horizontal overflow', desktopCheckout.overflow <= 1, `${desktopCheckout.overflow}px`);
	await capture('checkout-1440.png');

	await navigate(390, 844, '/checkout/');
	const mobileCheckout = await evaluate(`(() => {
		const action = document.querySelector('#place_order')?.getBoundingClientRect();
		const back = document.querySelector('.paper-checkout__back')?.getBoundingClientRect();
		return {
			overflow: document.documentElement.scrollWidth - innerWidth,
			page: Boolean(document.querySelector('.checkout-page')),
			fields: document.querySelectorAll('input, select, textarea').length,
			wideFields: [...document.querySelectorAll('input, select, textarea')].filter((field) => field.getBoundingClientRect().right > innerWidth + 1).length,
			paperActions: Boolean(action && back) && action.width >= 300 && back.top >= action.bottom,
		};
	})()`);
	assert('mobile checkout keeps all fields and Paper actions inside the viewport', mobileCheckout.page && mobileCheckout.fields >= 2 && mobileCheckout.wideFields === 0 && mobileCheckout.paperActions && mobileCheckout.overflow <= 1, JSON.stringify(mobileCheckout));
	await capture('checkout-390.png');

	await evaluate(`document.querySelector('[data-checkout-note-toggle]')?.click()`);
	await evaluate(`document.querySelector('[data-checkout-coupon-toggle]')?.click()`);
	const optionalCheckout = await evaluate(`(() => ({
		noteVisible: Boolean(document.querySelector('[data-checkout-note]')) && !document.querySelector('[data-checkout-note]').hidden,
		couponVisible: Boolean(document.querySelector('[data-checkout-coupon]')) && !document.querySelector('[data-checkout-coupon]').hidden,
		overflow: document.documentElement.scrollWidth - innerWidth,
	}))()`);
	assert('mobile checkout expands Paper coupon and order note controls', optionalCheckout.noteVisible && optionalCheckout.couponVisible && optionalCheckout.overflow <= 1, JSON.stringify(optionalCheckout));
	await capture('checkout-optional-390.png');

	if (couponCode) {
		const couponBefore = await evaluate(`document.querySelector('.paper-order-summary__total')?.innerText || ''`);
		await evaluate(`(() => {
			const input = document.querySelector('[name="paper_coupon_code"]');
			if (!input) return;
			input.value = ${JSON.stringify(couponCode)};
			document.querySelector('[data-checkout-coupon-apply]')?.click();
		})()`);
		await delay(2200);
		const couponAfter = await evaluate(`(() => ({
			total: document.querySelector('.paper-order-summary__total')?.innerText || '',
			discount: Boolean(document.querySelector('.paper-order-summary__discount')),
			overflow: document.documentElement.scrollWidth - innerWidth,
		}))()`);
		assert('checkout coupon applies through WooCommerce AJAX and refreshes the Paper summary', couponAfter.discount && couponAfter.total !== couponBefore && couponAfter.overflow <= 1, JSON.stringify({ before: couponBefore, after: couponAfter }));
		await capture('checkout-coupon-applied-390.png');
		await evaluate(`(async () => {
			const params = window.wc_checkout_params;
			if (!params?.remove_coupon_nonce) return false;
			const body = new URLSearchParams({ security: params.remove_coupon_nonce, coupon: ${JSON.stringify(couponCode)} });
			await fetch(params.wc_ajax_url.replace('%%endpoint%%', 'remove_coupon'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
				body,
				credentials: 'same-origin',
			});
			window.jQuery?.(document.body).trigger('update_checkout');
			return true;
		})()`);
		await delay(1800);
		const couponRemoved = await evaluate(`!document.querySelector('.paper-order-summary__discount')`);
		assert('coupon fixture is removed before independent checkout states', couponRemoved);
	}

	const submitMismatchedCheckout = async (width, screenshotName) => {
		await navigate(width, 1000, '/checkout/');
		await evaluate(`(() => {
			const values = {
				billing_email: 'paper-mismatch-a@example.test',
				billing_email_confirm: 'paper-mismatch-b@example.test',
				billing_first_name: 'Paper',
				billing_last_name: 'QA',
				billing_phone: '+79990000000',
			};
			for (const [name, value] of Object.entries(values)) {
				const field = document.querySelector('[name="' + name + '"]');
				if (!field) continue;
				field.value = value;
				field.dispatchEvent(new Event('input', { bubbles: true }));
				field.dispatchEvent(new Event('change', { bubbles: true }));
			}
			document.querySelector('#place_order')?.click();
		})()`);
		await delay(1800);
		const mismatch = await evaluate(`(() => {
			const notice = document.querySelector('.woocommerce-NoticeGroup-checkout, .woocommerce-error, [role="alert"]');
			const confirm = document.querySelector('[name="billing_email_confirm"]');
			return {
				text: notice?.innerText || '',
				invalid: confirm?.getAttribute('aria-invalid') === 'true' || confirm?.closest('.woocommerce-invalid') !== null,
				inline: confirm?.closest('.form-row')?.querySelector('.paper-checkout__field-error')?.innerText || '',
				separated: (() => {
					const title = notice?.querySelector('strong')?.getBoundingClientRect();
					const copy = notice?.querySelector('span')?.getBoundingClientRect();
					return Boolean(title && copy) && copy.top >= title.bottom;
				})(),
				overflow: document.documentElement.scrollWidth - innerWidth,
			};
		})()`);
		assert(`${width <= 575 ? 'mobile' : 'desktop'} checkout rejects mismatched e-mail before order creation`, /проверьте данные/i.test(mismatch.text) && mismatch.invalid && /совпад/i.test(mismatch.inline) && mismatch.separated && mismatch.overflow <= 1, JSON.stringify(mismatch));
		await capture(screenshotName);
	};

	await submitMismatchedCheckout(1440, 'checkout-email-error-1440.png');
	await submitMismatchedCheckout(390, 'checkout-email-error-390.png');

	if (qaUser && qaPassword) {
		await navigate(1440, 1000, '/my-account/');
		const loginNavigation = client.once('Page.loadEventFired');
		await evaluate(`(() => {
			const username = document.querySelector('#username');
			const password = document.querySelector('#password');
			const form = document.querySelector('form.woocommerce-form-login');
			if (!username || !password || !form) return false;
			username.value = ${JSON.stringify(qaUser)};
			password.value = ${JSON.stringify(qaPassword)};
			username.dispatchEvent(new Event('input', { bubbles: true }));
			password.dispatchEvent(new Event('input', { bubbles: true }));
			form.requestSubmit(form.querySelector('button[name="login"]'));
			return true;
		})()`);
		await Promise.race([loginNavigation, delay(5000)]);
		await delay(500);
		const loginState = await evaluate(`({ loggedIn: document.body.classList.contains('logged-in'), url: location.href })`);
		assert('local QA customer logs in before the account checkout state', loginState.loggedIn, JSON.stringify(loginState));
		await navigate(1440, 1000, '/cart/');
		const cartNormalization = client.once('Page.loadEventFired');
		const cartSubmitted = await evaluate(`(() => {
			const form = document.querySelector('.woocommerce-cart-form');
			const update = form?.querySelector('[name="update_cart"]');
			const quantities = [...(form?.querySelectorAll('input.qty') || [])];
			if (!form || !update || !quantities.length) return false;
			quantities.forEach((field) => { field.value = '1'; field.dispatchEvent(new Event('change', { bubbles: true })); });
			update.disabled = false;
			update.click();
			return true;
		})()`);
		if (cartSubmitted) {
			await Promise.race([cartNormalization, delay(5000)]);
			await delay(500);
		}
		await navigate(1440, 1000, '/checkout/');
		const accountCheckout = await evaluate(`(() => ({
			loggedIn: document.body.classList.contains('logged-in'),
			badge: Boolean(document.querySelector('.paper-checkout__account-badge')),
			createAccount: Boolean(document.querySelector('#createaccount')),
			emailReadonly: document.querySelector('[name="billing_email"]')?.readOnly === true,
			overflow: document.documentElement.scrollWidth - innerWidth,
		}))()`);
		assert('authenticated checkout keeps the Paper account state and locked account e-mail', accountCheckout.loggedIn && accountCheckout.badge && !accountCheckout.createAccount && accountCheckout.emailReadonly && accountCheckout.overflow <= 1, JSON.stringify(accountCheckout));
		await capture('checkout-account-1440.png');

		await navigate(390, 844, '/checkout/');
		const mobileAccountCheckout = await evaluate(`(() => {
			const actions = document.querySelector('.paper-checkout__actions')?.getBoundingClientRect();
			const summary = document.querySelector('.paper-checkout__summary')?.getBoundingClientRect();
			return {
				badge: Boolean(document.querySelector('.paper-checkout__account-badge')),
				overflow: document.documentElement.scrollWidth - innerWidth,
				wideFields: [...document.querySelectorAll('input, select, textarea')].filter((field) => field.getBoundingClientRect().right > innerWidth + 1).length,
				actionsBeforeSummary: Boolean(actions && summary) && actions.top < summary.top,
			};
		})()`);
		assert('mobile authenticated checkout matches the Paper account state', mobileAccountCheckout.badge && mobileAccountCheckout.actionsBeforeSummary && mobileAccountCheckout.wideFields === 0 && mobileAccountCheckout.overflow <= 1, JSON.stringify(mobileAccountCheckout));
		await capture('checkout-account-390.png');

	}

	const resultFixtures = [
		['waiting', process.env.ITSOFT_ORDER_WAITING_URL],
		['failed', process.env.ITSOFT_ORDER_FAILED_URL],
		['paid', process.env.ITSOFT_ORDER_PAID_URL],
	].filter(([, url]) => Boolean(url));

	for (const [state, url] of resultFixtures) {
		await navigate(1440, 1000, url);
		const desktopResult = await evaluate(`(() => ({
			overflow: document.documentElement.scrollWidth - innerWidth,
			state: document.querySelector('.paper-order-result')?.className || '',
			summary: Boolean(document.querySelector('.paper-order-result__summary')),
		}))()`);
		assert(`desktop ${state} order result matches the Paper state`, desktopResult.state.includes(`paper-order-result--${state}`) && desktopResult.summary && desktopResult.overflow <= 1, JSON.stringify(desktopResult));
		await capture(`order-${state}-1440.png`);

		await navigate(390, 844, url);
		const mobileResult = await evaluate(`(() => ({
			overflow: document.documentElement.scrollWidth - innerWidth,
			state: document.querySelector('.paper-order-result')?.className || '',
			actionsFit: [...document.querySelectorAll('.paper-order-result__actions a')].every((link) => link.getBoundingClientRect().right <= innerWidth + 1),
			emailPreview: Boolean(document.querySelector('.paper-order-result__email-preview')),
		}))()`);
		assert(`mobile ${state} order result fits the Paper state`, mobileResult.state.includes(`paper-order-result--${state}`) && mobileResult.actionsFit && (state !== 'paid' || mobileResult.emailPreview) && mobileResult.overflow <= 1, JSON.stringify(mobileResult));
		await capture(`order-${state}-390.png`);
	}

	if (keyOrderUrl) {
		await navigate(1440, 1000, keyOrderUrl);
		const protectedKeys = await evaluate(`(() => {
			const control = document.querySelector('[data-license-control]');
			const value = control?.querySelector('[data-license-value]');
			const section = document.querySelector('.itsoft-license-keys');
			return {
				section: Boolean(section) && section.getBoundingClientRect().height > 0 && getComputedStyle(section).display !== 'none',
				masked: Boolean(value?.dataset.masked) && value?.textContent.trim() === value?.dataset.masked,
				reveal: Boolean(control?.querySelector('[data-license-reveal]')),
				copy: Boolean(control?.querySelector('[data-license-copy]')),
				overflow: document.documentElement.scrollWidth - innerWidth,
			};
		})()`);
		assert('protected paid order renders the real masked key controls', protectedKeys.section && protectedKeys.masked && protectedKeys.reveal && protectedKeys.copy && protectedKeys.overflow <= 1, JSON.stringify(protectedKeys));
		await evaluate(`document.querySelector('[data-license-reveal]')?.click()`);
		const revealedKey = await evaluate(`document.querySelector('[data-license-value]')?.textContent.trim() || ''`);
		assert('protected paid order reveals only the fixture key on demand', revealedKey === expectedEmailKey, revealedKey);
		await capture('order-paid-with-key-1440.png');

		await navigate(390, 844, keyOrderUrl);
		const mobileProtectedKeys = await evaluate(`(() => ({
			section: (() => {
				const section = document.querySelector('.itsoft-license-keys');
				return Boolean(section) && section.getBoundingClientRect().height > 0 && getComputedStyle(section).display !== 'none';
			})(),
			overflow: document.documentElement.scrollWidth - innerWidth,
			controlsFit: [...document.querySelectorAll('[data-license-control] button')].every((button) => button.getBoundingClientRect().right <= innerWidth + 1),
		}))()`);
		assert('mobile protected paid order keeps real key controls inside the viewport', mobileProtectedKeys.section && mobileProtectedKeys.controlsFit && mobileProtectedKeys.overflow <= 1, JSON.stringify(mobileProtectedKeys));
		await capture('order-paid-with-key-390.png');
	}

	if (qaUser && qaPassword) {
		await navigate(1440, 1000, '/my-account/');
		const logoutUrl = await evaluate(`document.querySelector('a[href*="customer-logout"]')?.href || ''`);
		if (logoutUrl) await navigate(1440, 1000, logoutUrl);
	}

	if (emailMessageId) {
		const response = await fetch(`${mailpitUrl}/api/v1/message/${encodeURIComponent(emailMessageId)}`);
		const message = await response.json();
		const contentValid = /Лицензионные ключи/i.test(message.Subject || '')
			&& /itsoft-email-card/.test(message.HTML || '')
			&& (!expectedEmailKey || (message.HTML || '').includes(expectedEmailKey));
		assert('license fulfillment sends the real branded key email to local Mailpit', response.ok && contentValid, JSON.stringify({ status: response.status, subject: message.Subject }));

		for (const [width, height, suffix] of [[1440, 1000, '1440'], [390, 844, '390']]) {
			await client.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 575 });
			const frameTree = await client.send('Page.getFrameTree');
			await client.send('Page.setDocumentContent', { frameId: frameTree.frameTree.frame.id, html: message.HTML });
			await delay(800);
			const emailLayout = await evaluate(`(() => ({
				card: Boolean(document.querySelector('.itsoft-email-card')),
				overflow: document.documentElement.scrollWidth - innerWidth,
				cardWidth: Math.round(document.querySelector('.itsoft-email-card')?.getBoundingClientRect().width || 0),
			}))()`);
			assert(`${width <= 575 ? 'mobile' : 'desktop'} branded key email matches the Paper card`, emailLayout.card && emailLayout.overflow <= 1 && emailLayout.cardWidth <= Math.min(620, width - 32), JSON.stringify(emailLayout));
			await capture(`license-email-${suffix}.png`);
		}
	}

	await navigate(1440, 1000, '/my-account/');
	const desktopAccount = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.account-page')),
		login: Boolean(document.querySelector('.account-auth, .woocommerce-form-login')),
		register: Boolean(document.querySelector('.woocommerce-form-register, .account-auth__register')),
	}))()`);
	assert('desktop account entry retains login and registration actions', desktopAccount.page && desktopAccount.login, JSON.stringify(desktopAccount));
	assert('desktop account has no horizontal overflow', desktopAccount.overflow <= 1, `${desktopAccount.overflow}px`);
	await capture('account-guest-1440.png');

	await navigate(390, 844, '/my-account/');
	const mobileAccount = await evaluate(`(() => ({
		overflow: document.documentElement.scrollWidth - innerWidth,
		page: Boolean(document.querySelector('.account-page')),
		fields: [...document.querySelectorAll('.account-page input')].map((field) => Math.round(field.getBoundingClientRect().width)),
	}))()`);
	assert('mobile account form fits the viewport', mobileAccount.page && mobileAccount.fields.length >= 2 && mobileAccount.fields.every((width) => width <= 350) && mobileAccount.overflow <= 1, JSON.stringify(mobileAccount));
	await capture('account-guest-390.png');

	const supportingPages = [
		['articles', '/articles/'],
		['faq', '/faq/?faq_style_test=1'],
		['reviews', '/reviews/'],
		['how-to-buy', '/how-to-buy/'],
		['returns', '/obmen-i-vozvrat/'],
		['terms', '/terms/'],
		['privacy', '/privacy/'],
		['offer', '/offer/'],
		['downloads', '/download/'],
		['distribution-archive', '/distribution/'],
		['distribution-office', '/download/microsoft-office/'],
		['distribution-apps', '/download/ofisnye-prilozheniya/'],
		['distribution-empty', '/distribution/?dist=Office%202099'],
		['distribution', '/distribution/microsoft-visio-2021-professional/'],
		['article', '/stati/kak-aktivirovat-windows-10-11-po-czifrovomu-klyuchu/'],
		['search', '/?s=Windows%2011'],
		['not-found', '/paper-redesign-not-found/'],
	];
	const notFoundResponse = await fetch(new URL('/paper-redesign-not-found/', baseUrl), { redirect: 'manual' });
	assert('missing URL keeps a real HTTP 404 response', notFoundResponse.status === 404, `HTTP ${notFoundResponse.status}`);

	for (const [name, path] of supportingPages) {
		await navigate(1280, 800, path);
		const desktopSupporting = await evaluate(`(() => ({
			overflow: document.documentElement.scrollWidth - innerWidth,
			headerHeight: Math.round(document.querySelector('.header-main')?.getBoundingClientRect().height || 0),
			font: getComputedStyle(document.body).fontFamily,
			h1: document.querySelectorAll('h1').length,
			footer: Boolean(document.querySelector('.footer')),
			status404: document.body.classList.contains('error404'),
		}))()`);
		assert(`desktop ${name} follows the compact Paper shell`, desktopSupporting.overflow <= 1 && desktopSupporting.headerHeight === 80 && /Inter/i.test(desktopSupporting.font) && desktopSupporting.footer && (desktopSupporting.h1 >= 1 || (name === 'not-found' && desktopSupporting.status404)), JSON.stringify(desktopSupporting));
		await capture(`${name}-1280.png`);

		await navigate(390, 844, path);
		const mobileSupporting = await evaluate(`(() => ({
			overflow: document.documentElement.scrollWidth - innerWidth,
			headerHeight: Math.round(document.querySelector('.header-main')?.getBoundingClientRect().height || 0),
			wideMainControls: [...document.querySelectorAll('main input, main select, main textarea, main button')].filter((element) => {
				const rect = element.getBoundingClientRect();
				const style = getComputedStyle(element);
				return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && (rect.left < -1 || rect.right > innerWidth + 1);
			}).length,
			footer: Boolean(document.querySelector('.footer')),
		}))()`);
		assert(`mobile ${name} follows the shared Paper shell`, mobileSupporting.overflow <= 1 && mobileSupporting.headerHeight === 64 && mobileSupporting.wideMainControls === 0 && mobileSupporting.footer, JSON.stringify(mobileSupporting));
		await capture(`${name}-390.png`);
	}
} catch (error) {
	failures.push('browser harness');
	console.error(`FAIL browser harness: ${error.stack || error.message}`);
} finally {
	if (client) client.close();
	if (chrome.exitCode === null) chrome.kill();
	await delay(250);
	rmSync(profileDir, { recursive: true, force: true });
}

if (failures.length) {
	console.error(`\n${failures.length} Paper redesign check(s) failed.`);
	process.exit(1);
}

console.log('\nAll Paper redesign checks passed.');
