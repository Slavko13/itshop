import { existsSync } from 'node:fs';
import { expect, test, webkit } from '@playwright/test';
import { baseURL, waitForStablePage } from './helpers.mjs';

const localOrigin = new URL(baseURL);
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(localOrigin.hostname);

async function checkHeroImage(page, layout) {
	const artworkRequests = [];
	page.on('request', (request) => {
		const { pathname } = new URL(request.url());
		if (pathname.includes('/paper/home-hero/')) artworkRequests.push(pathname);
	});
	await page.goto('/');
	const art = page.locator('.home-hero__illustration');
	await expect(art).toBeVisible();
	await expect(art).toHaveAttribute('loading', 'eager');
	await expect(art).toHaveAttribute('fetchpriority', 'high');
	const image = await art.evaluate(async (element) => {
		await element.decode();
		const { width, height } = element.getBoundingClientRect();
		return { url: element.currentSrc, width, height };
	});
	const { pathname } = new URL(image.url);
	expect(pathname).toMatch(new RegExp(`/envelope-${layout}\\.svg$`, 'u'));
	expect(artworkRequests).toEqual([pathname]);
	if (layout === 'mobile') {
		await expect(page.locator('head link[rel="preload"][as="image"][href*="envelope-mobile.svg"][media*="no-preference"]')).toHaveAttribute('href', image.url);
	}
	const dimensions = layout === 'mobile' ? { width: 390, height: 526 } : { width: 1440, height: 796 };
	expect(image).toMatchObject(dimensions);
	const response = await page.request.get(image.url);
	expect(response.ok()).toBe(true);
	expect(response.headers()['content-type']).toContain('image/svg+xml');
	const svg = await response.text();
	expect(svg).toContain(`viewBox="0 0 ${dimensions.width} ${dimensions.height}"`);
	expect(svg).toMatch(/<path\b/u);
	expect(svg).not.toMatch(/<(?:image|foreignObject)\b|data:image\//iu);
}

test('mobile hero uses the same vector at 1x, 2x and 3x in Chromium', async ({ browser }, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile-chromium', 'Dedicated mobile asset matrix.');
	for (const scale of [1, 2, 3]) {
		const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: scale });
		try {
			await checkHeroImage(page, 'mobile');
		} finally {
			await page.close();
		}
	}
});

test('mobile Safari loads the vector hero at the Paper dimensions', async ({}, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile-chromium', 'Dedicated mobile WebKit check.');
	const executablePath = process.env.ITSOFT_WEBKIT_EXECUTABLE || webkit.executablePath();
	test.skip(!existsSync(executablePath), 'Install Playwright WebKit to run the Safari check.');
	const browser = await webkit.launch({ channel: '', executablePath });
	try {
		const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
		await checkHeroImage(page, 'mobile');
	} finally {
		await browser.close();
	}
});

test('desktop loads only its own vector hero composition', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== 'desktop-chromium', 'Desktop illustration check.');
	await checkHeroImage(page, 'desktop');
});

test('hero uses a still SVG when reduced motion is requested', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const image = page.locator('.home-hero__illustration');
	const source = await image.evaluate(async element => {
		await element.decode();
		return element.currentSrc;
	});
	expect(new URL(source).hash).toBe('#still');
	await page.goto(source);
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('hero loops a continuous light wave inside the pixel field', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	const source = await page.locator('.home-hero__illustration').evaluate(async image => {
		await image.decode();
		return image.currentSrc;
	});
	await page.goto(source);
	const result = await page.evaluate(async () => {
		const beam = document.querySelector('.hero-signal__beam');
		const [animation] = beam.getAnimations();
		animation.pause();
		await animation.ready;
		const { duration } = animation.effect.getTiming();
		const positions = [0, duration / 2, duration - 1].map(time => {
			animation.currentTime = time;
			return new DOMMatrix(getComputedStyle(beam).transform).m41;
		});
		const gradient = document.querySelector('#hero-signal-fill');
		return {
			positions,
			offsets: animation.effect.getKeyframes().map(keyframe => keyframe.computedOffset),
			clipping: beam.parentElement.getAttribute('clip-path'),
			gradientRepeat: gradient.getAttribute('spreadMethod'),
			period: Number(gradient.getAttribute('x2')) - Number(gradient.getAttribute('x1')),
			activeAnimations: document.getAnimations().length,
		};
	});
	expect(result.activeAnimations).toBe(1);
	expect(result.clipping).toBe('url(#hero-signal-pixels)');
	expect(result.gradientRepeat).toBe('repeat');
	expect(result.offsets).toEqual([0, 1]);
	expect(result.positions[1] - result.positions[0]).toBeCloseTo(result.period / 2, 0);
	expect(result.positions[2] - result.positions[0]).toBeCloseTo(result.period, 0);
});

test('mobile Safari fits the full store note above the footer', async ({}, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile-chromium', 'Dedicated mobile WebKit check.');
	const executablePath = process.env.ITSOFT_WEBKIT_EXECUTABLE || webkit.executablePath();
	test.skip(!existsSync(executablePath), 'Install Playwright WebKit to run the Safari check.');
	const browser = await webkit.launch({ channel: '', executablePath });
	try {
		const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
		await page.goto('/');
		for (const width of [320, 375, 390, 393, 414, 430]) {
			await page.setViewportSize({ width, height: 844 });
			const sizes = await page.locator('.home-store-note').evaluate((section) => {
				const blocks = [...section.querySelectorAll('h2, p')];
				return blocks.map((block) => {
					const range = document.createRange();
					range.selectNodeContents(block);
					const container = block.getBoundingClientRect();
					const lines = [...range.getClientRects()].filter((line) => line.width > 0);
					return {
						width: container.width,
						lineCount: lines.length,
						fits: lines.every((line) => line.left >= container.left - 1 && line.right <= container.right + 1),
					};
				});
			});
			for (const block of sizes) {
				expect(block.width).toBe(Math.min(width - 40, 350));
				expect(block.lineCount).toBeGreaterThan(0);
				expect(block.fits).toBe(true);
			}
		}
	} finally {
		await browser.close();
	}
});

test('footer shares the Paper wordmark and layout on the homepage and legal pages', async ({ page }, testInfo) => {
	const width = page.viewportSize().width;
	test.skip(![390, 1440].includes(width), 'Native Paper footer widths.');
	const mobile = width === 390;
	for (const route of ['/', '/privacy/']) {
		await page.goto(route);
		await waitForStablePage(page);
		const footer = page.locator('#site-footer');
		const logo = footer.locator('.brand-logo__image');
		await expect(logo).toHaveAttribute('src', /\/paper\/wordmark-light\.svg$/u);
		await expect(logo).toHaveCSS('filter', 'none');
		await expect(logo).toHaveCSS('width', mobile ? '119px' : '133px');
		await expect(logo).toHaveCSS('height', mobile ? '25px' : '28px');
		const footerBox = await footer.boundingBox();
		expect(footerBox.height).toBeCloseTo(mobile ? 629 : 415, 0);
		const links = footer.locator('.footer__docs .docs__link');
		const boxes = await Promise.all((await links.all()).map((link) => link.boundingBox()));
		expect(boxes.map(({ x }) => Math.round(x))).toEqual(mobile ? [20, 20, 20] : [408, 905, 1316]);
		await expect(footer.getByText(/DUALWEB/u)).toHaveCount(0);
		if (route === '/') {
			const cookie = page.locator('#cn-close-notice');
			if (await cookie.isVisible()) await cookie.click();
			await testInfo.attach('footer', { body: await footer.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
		}
	}
});

test('privacy links to the configured site address while retaining external policy references', async ({ page }) => {
	await page.goto('/privacy/');
	const article = page.locator('.legal-paper__content');
	const address = article.locator('p').filter({ hasText: 'Наш адрес сайта:' }).getByRole('link');
	await expect(address).toHaveText(localOrigin.origin);
	await expect(address).toHaveAttribute('href', localOrigin.origin);
	await expect(article.getByText(/https:\/\/automattic\.com\/privacy\//u)).toBeVisible();
});

test('guest review state remains clear and links to account login', async ({ page }, testInfo) => {
	await page.goto('/reviews/');
	const card = page.locator('.page-reviews__form-card');
	await expect(card.getByRole('link', { name: 'Войдите в аккаунт' })).toHaveAttribute('href', /\/my-account\/$/u);
	await expect(card.locator('form')).toHaveCount(0);
	if ([390, 1440].includes(page.viewportSize().width)) {
		await waitForStablePage(page);
		const cookie = page.locator('#cn-close-notice');
		if (await cookie.isVisible()) await cookie.click();
		await testInfo.attach('guest-review-page', { body: await page.screenshot({ fullPage: true, animations: 'disabled' }), contentType: 'image/png' });
	}
});

test('buyer review uses the signed-in identity and only allows their purchased products', async ({ context, page }, testInfo) => {
	const buyerSession = process.env.ITSOFT_REVIEW_BUYER_SESSION;
	test.skip(!isLocal || !buyerSession, 'Requires an isolated local buyer session.');
	const { name, value } = JSON.parse(buyerSession);
	await context.addCookies([{ name, value, url: localOrigin.origin, httpOnly: true }]);
	await page.goto('/reviews/');
	const cookie = page.locator('#cn-close-notice');
	if (await cookie.isVisible()) await cookie.click();
	const form = page.locator('.page-reviews__form');
	const fields = [form.getByLabel('Имя', { exact: true }), form.getByLabel('E-mail', { exact: true })];
	for (const field of fields) {
		await expect(field).toBeVisible();
		await expect(field).toHaveValue(/\S/u);
		await expect(field).toHaveAttribute('readonly', '');
		expect(await field.getAttribute('name')).toBeNull();
	}
	const product = form.locator('#review-product');
	const productOptions = await product.locator('option[value]:not([value=""])').all();
	expect(productOptions.length).toBeGreaterThan(0);
	if (productOptions.length > 1) {
		await expect(product).toBeVisible();
		await expect(product).toHaveValue('');
		await product.selectOption(await productOptions[1].getAttribute('value'));
	} else {
		await expect(product).toHaveValue(await productOptions[0].getAttribute('value'));
	}
	await expect(form.locator('input[type="radio"][name="rating"]')).toHaveCount(5);
	const comment = form.getByLabel('Ваш отзыв');
	await expect(comment).toBeVisible();
	const submit = form.getByRole('button', { name: 'Отправить отзыв' });
	await expect(submit).toBeEnabled();
	if (page.viewportSize().width <= 767) {
		for (const field of fields) {
			await expect(field).toHaveCSS('height', '46px');
			await expect(field.locator('..')).toHaveCSS('font-size', '13px');
		}
		await expect(submit).toHaveCSS('height', '44px');
	}
	expect(await form.evaluate((element) => element.checkValidity())).toBe(false);
	await testInfo.attach('buyer-review-form', { body: await page.locator('.page-reviews__form-card').screenshot({ animations: 'disabled' }), contentType: 'image/png' });
	await form.locator('label[for="review-rating-5"]').click();
	await expect(form.locator('#review-rating-5')).toBeChecked();
	await comment.fill('Тестовый отзыв для проверки формы.');
	expect(await form.evaluate((element) => element.checkValidity())).toBe(true);
});
