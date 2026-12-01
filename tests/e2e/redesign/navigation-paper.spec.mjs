import { test, expect } from '@playwright/test';

test('mobile header aligns the menu, search, account and cart on shared routes', async ({ page }) => {
	test.skip(page.viewportSize().width !== 390, 'Mobile Paper reference');
	const actions = ['.mobile-nav__burger', '.header-main__search .search__mobile-button', '.header-main__user .user-nav__login', '.header-main__user .user-nav__cart'];
	for (const route of ['/', '/shop/', '/articles/', '/faq/', '/my-account/', '/cart/']) {
		await page.goto(route, { waitUntil: 'domcontentloaded' });
		const header = page.locator('.header-main__row');
		const logo = header.locator('.header-main__logo .brand-logo__image');
		await expect(logo).toHaveAttribute('src', /\/paper\/wordmark\.svg$/u);
		await expect(logo).toHaveCSS('height', '25px');
		await expect(logo).toHaveCSS('width', '122px');
		const boxes = await Promise.all(actions.map((selector) => header.locator(selector).boundingBox()));
		for (const [index, box] of boxes.entries()) {
			expect([box.width, box.height], `${route} ${actions[index]}`).toEqual([44, 44]);
			expect(Math.abs(box.y + box.height / 2 - 32), `${route} ${actions[index]}`).toBeLessThanOrEqual(.5);
		}
		expect(boxes.map((box) => Math.round(box.x + box.width / 2)), route).toEqual([31, 267, 312, 357]);
	}
});

test('catalog menu shows the default branch and real archive links', async ({ page }) => {
	await page.goto('/');
	const menu = page.locator('.catalog__nav');
	const mobile = page.viewportSize().width <= 1024;
	const trigger = page.locator(mobile ? '.mobile-nav__burger' : '.catalog-btn');
	if (mobile) await trigger.click();
	else await trigger.hover();
	await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	await expect(menu.locator('.is-default .catalog-nav__parent-link')).toHaveText('Microsoft Office');
	await expect(menu.getByRole('link', { name: 'Microsoft SQL Server' })).toHaveAttribute('href', /microsoft-sql-server/);
	await expect(menu.getByRole('link', { name: 'Весь каталог' })).toBeVisible();

	for (const branch of ['Microsoft Office', 'Microsoft Windows']) {
		const branchToggle = menu.locator(`button[aria-label="Показать подкатегории: ${branch}"]`);
		if (mobile) {
			await branchToggle.click();
		} else {
			await menu.getByRole('link', { name: branch, exact: true }).hover();
		}
		await expect(branchToggle).toHaveAttribute('aria-expanded', 'true');
		await expect(menu.locator('.open .catalog-nav__children-title')).toHaveText(branch);
		await expect(menu.locator('.open .catalog-nav__children-panel').getByRole('link', { name: `Все продукты ${branch}` })).toBeVisible();
		if (page.viewportSize().width === 390) {
			const layout = await menu.locator('.catalog-nav__layout').boundingBox();
			expect(layout).toEqual({ x: 20, y: 88, width: 350, height: branch === 'Microsoft Office' ? 544 : 320 });
			const rows = await menu.locator('.open .catalog-nav__child-link').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
			expect(rows.every((height) => height === 44)).toBe(true);
		}
		if (mobile) await menu.getByRole('button', { name: /Каталог программ/ }).click();
	}
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	await trigger.click();
	await expect(menu.locator('.open')).toHaveCount(0);
	if (!mobile) {
		const branchToggle = menu.getByRole('button', { name: 'Показать подкатегории: Microsoft Office' });
		await branchToggle.focus();
		await page.keyboard.press('Enter');
		await expect(branchToggle).toHaveAttribute('aria-expanded', 'true');
	}
});

test('help panel stays above the backdrop and closes back to its trigger', async ({ page }) => {
	await page.goto('/');
	const mobile = page.viewportSize().width <= 1024;
	const rootTrigger = page.locator(mobile ? '.mobile-nav__burger' : '.header-help__toggle');
	if (mobile) await rootTrigger.click();
	else await rootTrigger.hover();
	if (mobile) await page.locator('.catalog-nav__help-toggle').click();
	const menu = page.locator(mobile ? '#itsoft-mobile-help' : '#itsoft-desktop-help');
	await expect(menu.getByRole('link')).toHaveCount(4);
	if (page.viewportSize().width === 390) {
		expect(await menu.boundingBox()).toEqual({ x: 20, y: 88, width: 350, height: 320 });
		const rows = await menu.locator('.header-help__links a').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
		expect(rows).toEqual([62, 62, 62]);
	}
	for (const link of await menu.getByRole('link').all()) {
		await expect(link).toBeVisible();
		await expect(link).toHaveAttribute('href', /https?:\/\//);
	}
	await menu.getByRole('button', { name: 'Закрыть помощь' }).click();
	await expect(menu).toBeHidden();
	await expect(rootTrigger).toBeFocused();
});

test('desktop header menus stay open through the pointer gap and switch on hover', async ({ page }) => {
	test.skip(page.viewportSize().width <= 1024, 'Desktop pointer interaction');
	await page.goto('/shop/');
	const catalog = page.locator('.catalog-btn');
	const catalogPanel = page.locator('#itsoft-catalog-navigation');
	const help = page.locator('.header-help__toggle');
	const helpPanel = page.locator('#itsoft-desktop-help');
	await catalog.hover();
	const branch = catalogPanel.getByRole('link', { name: 'Microsoft Office', exact: true });
	await branch.hover();
	await expect(catalogPanel.getByRole('link', { name: 'Все продукты Microsoft Office' })).toBeVisible();
	await help.hover();
	await expect(catalogPanel).toBeHidden();
	await expect(catalog).toHaveAttribute('aria-expanded', 'false');
	await expect(help).toHaveAttribute('aria-expanded', 'true');
	const faq = helpPanel.getByRole('link', { name: /Вопросы и ответы/ });
	await faq.hover();
	await expect(faq).toBeVisible();
	await page.mouse.move(12, 580);
	await expect(helpPanel).toBeHidden();
	await expect(help).toHaveAttribute('aria-expanded', 'false');
	await expect(page.locator('body')).not.toHaveClass(/header-help-open|catalog-menu-open/u);
	await help.focus();
	await page.keyboard.press('Space');
	await expect(helpPanel).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(helpPanel).toBeHidden();
	await expect(help).toBeFocused();
});

test('header search uses only the selectable suggestions for the current layout', async ({ page }) => {
	await page.goto('/');
	const search = page.locator('.header-main__search');
	const trigger = search.getByRole('button', { name: 'Открыть поиск' });
	await trigger.click();
	const input = search.getByRole('combobox');
	await expect(input).toBeFocused();
	const mobile = page.viewportSize().width <= 1024;
	if (mobile) {
		await expect(search.getByRole('button', { name: 'Найти' })).toBeDisabled();
		const categoryArrows = search.locator('.search__category-list a > span');
		await expect(categoryArrows).toHaveCount(2);
		for (const arrow of await categoryArrows.all()) {
			await expect(arrow).toHaveCSS('font-size', '16px');
		}
	}
	await input.fill('Windows');
	const options = search.getByRole('option');
	await expect(options).toHaveCount(mobile ? 1 : 3);
	if (mobile) await expect(search.locator('.search-suggestions__all')).toHaveCSS('font-weight', '550');
	await input.press('ArrowDown');
	await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
	await search.locator('.search-suggestions__all').click();
	await expect(page.getByRole('heading', { name: 'Результаты поиска', exact: true })).toBeVisible();
	const count = page.locator('.itsoft-search__count');
	await expect(count).toHaveText(/найдено?\s+[\d\s]+результат(?:а|ов)?\./u);
	const match = (await count.textContent()).match(/(\d+)\s+(результат(?:а|ов)?)/u);
	const expectedForm = { one: 'результат', few: 'результата', many: 'результатов' }[new Intl.PluralRules('ru').select(Number(match[1]))];
	expect(match[2]).toBe(expectedForm);
	const images = page.locator('.itsoft-search .catalog-card__image-link .catalog-card__image');
	expect(await images.count()).toBeGreaterThan(0);
	for (const image of await images.all()) {
		await expect(image).toHaveCSS('object-fit', 'contain');
		const fits = await image.evaluate((element) => element.getBoundingClientRect().height <= element.parentElement.getBoundingClientRect().height + 1);
		expect(fits).toBe(true);
	}
	await expect(page.locator('.itsoft-search__pagination .current')).toHaveText('1');
	const cookieClose = page.locator('#cn-close-notice');
	if (await cookieClose.isVisible()) await cookieClose.click();
	await page.locator('.itsoft-search__pagination').getByRole('link', { name: /Дальше/ }).click();
	await expect(page.locator('.itsoft-search__pagination .current')).toHaveText('2');
});

test('footer legal links match the headings of their destination documents', async ({ page }) => {
	await page.goto('/');
	const documents = page.locator('.footer__docs');
	const links = [];
	for (const [name, path] of [['Пользовательское соглашение', '/terms/'], ['Политика конфиденциальности', '/privacy/'], ['Оферта', '/offer/']]) {
		const link = documents.getByRole('link', { name, exact: true });
		await expect(link).toBeVisible();
		const href = await link.getAttribute('href');
		expect(new URL(href, page.url()).pathname).toBe(path);
		links.push({ name, href });
	}
	for (const { name, href } of links) {
		await page.goto(href);
		await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
	}
});

test('the homepage and footer use the same article archive', async ({ page }) => {
	await page.goto('/');
	const homepageLinks = page.locator('.useful-articles :is(a.btn-show-all, a.useful-articles__show-more)');
	const footerLink = page.locator('#site-footer').getByRole('link', { name: 'Полезные статьи', exact: true });
	await expect(footerLink).toHaveAttribute('href', /\/articles\/$/u);
	await expect(homepageLinks.filter({ visible: true })).toHaveAttribute('href', await footerLink.getAttribute('href'));
	await page.goto(await footerLink.getAttribute('href'));
	const articles = page.locator('.articles-paper--index .articles-paper__card');
	await expect(articles.first().getByRole('link', { name: 'Читать статью' })).toBeVisible();
	const target = await articles.first().getByRole('link', { name: 'Читать статью' }).getAttribute('href');
	await page.goto(target);
	await expect(page.locator('.article-paper h1')).toBeVisible();
});

test('not-found page returns 404 and offers a working search', async ({ page }) => {
	const response = await page.goto('/this-page-does-not-exist-paper-qa/');
	expect(response.status()).toBe(404);
	const main = page.locator('.not-found-page');
	await expect(main.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible();
	const width = page.viewportSize().width;
	if (width === 390) {
		expect(await main.locator('.not-found-page__card').boundingBox()).toEqual({ x: 20, y: 88, width: 350, height: 344 });
		expect(await main.locator('input[type="search"]').boundingBox()).toEqual({ x: 44, y: 302, width: 204, height: 46 });
	} else if (width === 1440) {
		expect(await main.locator('.not-found-page__card').boundingBox()).toEqual({ x: 370, y: 108, width: 700, height: 351 });
		expect(await main.locator('input[type="search"]').boundingBox()).toEqual({ x: 394, y: 329, width: 550, height: 46 });
	}
	await main.locator('input[type="search"]').fill('Windows 99');
	await main.getByRole('button', { name: 'Найти' }).click();
	await expect(page.getByRole('heading', { name: 'Ничего не найдено' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Очистить запрос' })).toBeVisible();
	if (width === 390 || width === 1440) {
		const empty = await page.locator('.itsoft-search__empty').boundingBox();
		expect(empty).toEqual(width === 390 ? { x: 20, y: 238, width: 350, height: 316 } : { x: 80, y: 298, width: 1280, height: 237 });
	}
});
