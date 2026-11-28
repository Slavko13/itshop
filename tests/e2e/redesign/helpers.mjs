import { request } from '@playwright/test';

export const baseURL = process.env.ITSOFT_BASE_URL || 'http://localhost:8080';

function xmlLocations(xml) {
	return [...xml.matchAll(/<loc>(.*?)<\/loc>/gisu)].map((match) => match[1].replaceAll('&amp;', '&').trim());
}

export async function discoverPublicUrls() {
	const context = await request.newContext({ baseURL, ignoreHTTPSErrors: true });
	try {
		const index = await context.get('/wp-sitemap.xml');
		if (!index.ok()) throw new Error(`wp-sitemap.xml returned ${index.status()}`);
		const sitemapUrls = xmlLocations(await index.text());
		const publicUrls = new Set([
			'/', '/shop/', '/cart/', '/checkout/', '/my-account/', '/distribution/',
			'/reviews/', '/articles/', '/faq/', '/download/', '/obmen-i-vozvrat/',
			'/privacy/', '/offer/', '/?s=windows', '/?s=definitely-no-results-paper-audit',
		].map((path) => new URL(path, baseURL).href));

		for (const sitemapUrl of sitemapUrls) {
			const response = await context.get(sitemapUrl);
			if (!response.ok()) throw new Error(`${sitemapUrl} returned ${response.status()}`);
			for (const url of xmlLocations(await response.text())) {
				const parsed = new URL(url);
				const local = new URL(baseURL);
				parsed.protocol = local.protocol;
				parsed.host = local.host;
				parsed.hash = '';
				publicUrls.add(parsed.href);
			}
		}

		return [...publicUrls].sort((a, b) => a.localeCompare(b, 'ru'));
	} finally {
		await context.dispose();
	}
}

export async function waitForStablePage(page) {
	await page.waitForLoadState('domcontentloaded');
	await page.waitForLoadState('networkidle', { timeout: 2_000 }).catch(() => {});
	await page.evaluate(async () => {
		const timeout = new Promise((resolve) => setTimeout(resolve, 2_000));
		const visibleImages = [...document.images].filter((image) => {
			const rect = image.getBoundingClientRect();
			return rect.top < window.innerHeight * 1.5 && rect.bottom > -window.innerHeight * .5;
		});
		const assets = Promise.all([
			document.fonts?.ready || Promise.resolve(),
			...(visibleImages.map((image) => {
				if (image.complete) return Promise.resolve();
				return new Promise((resolve) => {
					image.addEventListener('load', resolve, { once: true });
					image.addEventListener('error', resolve, { once: true });
				});
			})),
		]);
		await Promise.race([assets, timeout]);
	});
}

export async function horizontalOverflow(page) {
	return page.evaluate(() => Math.max(
		0,
		document.documentElement.scrollWidth - document.documentElement.clientWidth,
		document.body?.scrollWidth - document.documentElement.clientWidth,
	));
}

export async function unbrokenTextOverflow(locator, text) {
	return locator.evaluateAll((elements, text) => elements.map((element) => {
		const original = [...element.childNodes];
		element.textContent = text;
		try {
			const range = document.createRange();
			range.selectNodeContents(element);
			return Math.max(0, range.getBoundingClientRect().right - element.getBoundingClientRect().right);
		} finally {
			element.replaceChildren(...original);
		}
	}), text);
}

export function artifactName(url) {
	const parsed = new URL(url);
	const raw = `${parsed.pathname}${parsed.search}`.replace(/^\/+|\/+$/g, '') || 'home';
	return raw.replace(/[^a-z0-9а-яё]+/giu, '-').replace(/^-+|-+$/g, '').slice(0, 110) || 'page';
}
