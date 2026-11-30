import { chromium, expect, test } from '@playwright/test';
import { baseURL, horizontalOverflow, waitForStablePage } from './helpers.mjs';

const productSection = '.home-main > .popular-products:not(.recommend-products)';

async function openHome(page, classicScrollbar = false) {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await waitForStablePage(page);
	const dismiss = page.locator('#cn-close-notice:visible');
	if (await dismiss.count()) await dismiss.click();
	if (classicScrollbar) {
		await page.addStyleTag({ content: 'html { overflow-y: scroll !important; } html::-webkit-scrollbar { width: 15px !important; }' });
		await expect.poll(() => page.evaluate(() => innerWidth - document.documentElement.clientWidth)).toBe(15);
	}
}

async function checkHomeWidth(page, scrollbarWidth) {
	const viewport = page.viewportSize().width;
	const layoutWidth = await page.evaluate(() => document.documentElement.clientWidth);
	expect(viewport - layoutWidth).toBe(scrollbarWidth);
	expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
	for (const block of await page.locator(`.shop-cats, ${productSection}, .useful-articles`).all()) {
		const { x, width } = await block.boundingBox();
		expect(x).toBe(0);
		expect(width).toBe(layoutWidth);
	}
	if (viewport > 390) return;
	for (const selector of ['.shop-cats__list', `${productSection} .products-block__viewport`, '.useful-articles__list', '.useful-articles__show-more', '#site-footer .footer__grid']) {
		expect((await page.locator(selector).boundingBox()).x, selector).toBe(20);
	}
	for (const carousel of await page.locator(`${productSection} .products-block__viewport, .useful-articles__list`).all()) {
		const sizes = await carousel.evaluate((element) => ({ viewport: element.clientWidth, cards: element.scrollWidth }));
		expect(sizes.cards).toBeGreaterThan(sizes.viewport);
		await carousel.evaluate((element) => element.scrollTo({ left: element.scrollWidth, behavior: 'instant' }));
		await expect.poll(() => carousel.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
		await carousel.evaluate((element) => element.scrollTo({ left: 0, behavior: 'instant' }));
	}
	const articlesButton = page.locator('.useful-articles__show-more');
	await expect(articlesButton).toHaveCSS('border-radius', '8px');
	await articlesButton.scrollIntoViewIfNeeded();
	const { width, height } = await articlesButton.boundingBox();
	expect([width, height]).toEqual([layoutWidth - 40, 44]);
	const corners = await articlesButton.evaluate((button) => {
		const { left, top, right, bottom } = button.getBoundingClientRect();
		return [[left + 5, top + 5], [right - 5, top + 5], [left + 5, bottom - 5], [right - 5, bottom - 5]]
			.map(([x, y]) => button.contains(document.elementFromPoint(x, y)));
	});
	expect(corners).toEqual([true, true, true, true]);
}

test('home acceptance keeps the Paper typography, discounts, article actions and footer', async ({ page }, testInfo) => {
	const width = page.viewportSize().width;
	test.skip(width !== 1440 && width !== 390, 'Native Paper viewport');
	const mobile = width === 390;
	await openHome(page);
	const title = page.locator('.home-hero__title');
	for (const line of await title.locator(':scope > *').all()) {
		await expect(line).toHaveCSS('letter-spacing', mobile ? '-1.8px' : '-3.1px');
		await expect(line).toHaveCSS('font-size', mobile ? '36px' : '66px');
		await expect(line).toHaveCSS('line-height', mobile ? '40px' : '78px');
	}
	expect(await title.innerText()).toBe('Лицензионное ПО\nбез переплат');
	const heading = page.locator('.shop-cats .home-section-heading p');
	await expect(heading).toHaveText('Перейдите сразу к нужной линейке программ и версий');
	await expect(heading).toHaveCSS('color', mobile ? 'rgb(101, 94, 112)' : 'rgb(18, 18, 18)');

	const discounts = page.locator(`${productSection} .catalog-card__discount`);
	const card = page.locator(`${productSection} .catalog-card`).first();
	if (!await discounts.count()) {
		// The live-popularity selection can contain no sale items. Exercise the style without changing catalog prices.
		await card.locator('.catalog-card__media').evaluate((media) => {
			const labels = document.createElement('div');
			labels.className = 'catalog-card__labels';
			labels.setAttribute('data-test-discount', '');
			const badge = document.createElement('span');
			badge.className = 'catalog-card__discount';
			badge.textContent = '-4%';
			labels.append(badge);
			media.prepend(labels);
		});
		testInfo.annotations.push({ type: 'fixture', description: 'The current selection has no discounts. This check used the component markup in the browser only.' });
	}
	const discountStyles = {
		'background-color': 'rgb(112, 69, 232)', color: 'rgb(255, 255, 255)',
		'font-size': mobile ? '12px' : '14px', 'font-weight': mobile ? '600' : '500',
		'line-height': mobile ? '18px' : '20px', 'border-radius': mobile ? '20px' : '8px',
		'padding-block': mobile ? '3px' : '4px', 'padding-inline': mobile ? '9px' : '8px',
	};
	for (const discount of await discounts.all()) {
		await expect(discount).toHaveText(/^-[1-9]\d*%$/);
		for (const [property, expected] of Object.entries(discountStyles)) await expect(discount).toHaveCSS(property, expected);
		if (!mobile) await expect(discount.locator('..')).toHaveCSS('top', '10px');
	}
	await card.locator('[data-test-discount]').evaluateAll((labels) => labels.forEach((label) => label.remove()));
	await expect(card.locator('.catalog-card__title .catalog-card__link')).toHaveCSS('color', mobile ? 'rgb(33, 25, 54)' : 'rgb(112, 69, 232)');
	const quickBuy = card.locator('.catalog-card__home-quick');
	const details = card.locator('.catalog-card__home-details');
	if (mobile) {
		for (const action of [quickBuy, details]) {
			await expect(action).toHaveCSS('height', '44px');
			await expect(action).toHaveCSS('border-radius', '8px');
		}
		await expect(quickBuy).toHaveCSS('box-shadow', 'none');
		await expect(details).toHaveCSS('border-top-color', 'rgb(112, 69, 232)');
		await expect(details).toHaveCSS('border-top-width', '1px');
	}

	const articleTitles = page.locator('.useful-articles .item-posts__title');
	for (const info of await page.locator('.useful-articles .item-posts__info').all()) await expect(info).toHaveCSS('box-shadow', 'none');
	if (mobile) {
		const article = page.locator('.useful-articles .item-posts__item').first();
		const { width: articleWidth, height } = await article.boundingBox();
		expect([articleWidth, height]).toEqual([282, 338]);
		const articleTitle = articleTitles.first();
		await expect(articleTitle).toHaveCSS('font-size', '17px');
		await expect(articleTitle).toHaveCSS('font-weight', '550');
		await expect(articleTitle).toHaveCSS('letter-spacing', 'normal');
		await expect(articleTitle).toHaveCSS('width', '254px');
		await expect(articleTitle.locator('br')).toBeHidden();
		const date = article.locator('.item-posts__date');
		await expect(date).toHaveCSS('color', 'rgb(101, 94, 112)');
		await expect(date).toHaveCSS('font-size', '13px');
		await expect(date).toHaveCSS('line-height', '20px');
		const link = article.getByRole('link', { name: 'Читать статью' });
		await expect(link).toHaveCSS('font-weight', '550');
		await expect(link).toHaveCSS('line-height', '21px');
		const articleBottom = await article.evaluate((element) => element.getBoundingClientRect().bottom);
		expect(await link.evaluate((element) => element.getBoundingClientRect().bottom)).toBeLessThan(articleBottom);
	} else {
		expect(await articleTitles.nth(0).innerText()).toBe('Установка Windows 11 без\nИнтернета и аккаунта Microsoft');
		expect(await articleTitles.nth(1).innerText()).toBe('Как скачать и активировать\nMicrosoft Office 2024 LTSC\nProfessional Plus');
	}

	const footer = page.locator('#site-footer');
	const schedule = footer.locator('.footer__work');
	await expect(schedule).toHaveCSS('font-weight', '400');
	await expect(schedule).toHaveCSS('line-height', mobile ? '20px' : '19px');
	await expect(schedule).toHaveCSS('color', mobile ? 'rgb(228, 218, 251)' : 'rgb(173, 166, 194)');
	for (const link of await footer.locator('.docs__link').all()) {
		await expect(link).toHaveCSS('font-size', mobile ? '13px' : '12px');
		await expect(link).toHaveCSS('font-weight', '400');
		await expect(link).toHaveCSS('line-height', mobile ? '20px' : '18px');
		await expect(link).toHaveCSS('color', mobile ? 'rgb(228, 218, 251)' : 'rgb(196, 190, 216)');
	}
	if (mobile) {
		await expect(footer.locator('.footer__telegram')).toHaveCSS('color', 'rgb(228, 218, 251)');
		expect(await footer.locator('.footer__telegram-arrow').evaluate((element) => getComputedStyle(element, '::before').content)).toBe('"↗"');
	}
	const allArticles = page.locator('.useful-articles__show-more');
	await expect(allArticles).toHaveAttribute('href', /\/articles\/$/u);
	await expect(footer.getByRole('link', { name: 'Полезные статьи' })).toHaveAttribute('href', /\/articles\/$/u);
	await checkHomeWidth(page, 0);
	await page.evaluate(() => scrollTo(0, 0));
	await testInfo.attach('home', { body: await page.screenshot({ fullPage: true, animations: 'disabled' }), contentType: 'image/png' });
	await allArticles.click();
	await expect(page).toHaveURL(/\/articles\/$/u);
});

test('home acceptance follows the available width with a classic Chromium scrollbar', async ({}, testInfo) => {
	const viewport = testInfo.project.use.viewport;
	test.skip(viewport.width !== 1440 && viewport.width !== 390, 'Native Paper viewport');
	const browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--disable-features=OverlayScrollbar'] });
	try {
		const page = await browser.newPage({ baseURL, viewport, isMobile: false, hasTouch: false });
		await openHome(page, true);
		const articles = page.locator('.useful-articles');
		for (const width of viewport.width === 390 ? [390, 320] : [viewport.width]) {
			await page.setViewportSize({ ...viewport, width });
			await checkHomeWidth(page, 15);
			await articles.scrollIntoViewIfNeeded();
			await testInfo.attach(`home-classic-scrollbar-${width}`, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
		}
	} finally {
		await browser.close();
	}
});
