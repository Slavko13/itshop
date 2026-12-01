import { expect, test } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const families = [
	{ ids: ['19VM-0', '1A19-0'], route: '/stati/ustanovka-windows-11-bez-interneta-i-akkaunta-microsoft/', root: '.article-paper' },
	{ ids: ['1A4I-0', '1A8B-0'], route: '/how-to-buy/', root: '.info-paper--how' },
	{ ids: ['1AIJ-0', '1ANY-0'], route: '/reviews/', root: '.reviews-paper' },
	{ ids: ['1AQN-0', '1AUJ-0'], route: '/obmen-i-vozvrat/', root: '.info-paper--returns' },
	{ ids: ['1AWS-0', '1B3M-0'], route: '/download/', root: '.downloads-paper' },
	{ ids: ['1B86-0', '1BE5-0'], route: '/distribution/', root: '.distribution-archive' },
	{ ids: ['1BK4-0', '1BP4-0'], route: '/download/microsoft-office/', root: '.distribution-taxonomy' },
	{ ids: ['1BU4-0', '1BYE-0'], route: '/download/ofisnye-prilozheniya/', root: '.distribution-taxonomy' },
	{ ids: ['1C2O-0', '1C6A-0'], route: '/distribution/?dist=Office+2099', root: '.distribution-archive' },
	{ ids: ['1C9W-0', '1CES-0'], route: '/distribution/microsoft-project-2021-professional/', root: '.distribution-single' },
	{ ids: ['1DO2-0', '1DRX-0'], route: '/terms/', root: '.legal-paper' },
	{ ids: ['1E2G-0', '1E6B-0'], route: '/offer/', root: '.legal-paper' },
	{ ids: ['21JY-0', '221K-0'], route: '/', root: '#cookie-notice', cookie: true },
];

for (const family of families) {
		test(`Support Paper ${family.ids.join(', ')} ${family.route}`, async ({ browser }, testInfo) => {
			test.skip(!['desktop-chromium', 'mobile-chromium'].includes(testInfo.project.name), 'Native Paper viewports');
			const mobile = testInfo.project.name === 'mobile-chromium';
			const id = family.ids[Number(mobile)];
			const directory = join('artifacts/redesign/parity', id);
			const capture = process.env.ITSOFT_WRITE_PAPER_CAPTURE === '1';
			const paper = capture ? await readFile(join(directory, 'paper.png')) : null;
			const width = paper?.readUInt32BE(16) || (mobile ? 390 : 1440);
			const height = family.cookie && paper ? paper.readUInt32BE(20) : (mobile ? 844 : 1000);
			const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
			try {
				const page = await context.newPage();
				const response = await page.goto(family.route);
				expect(response?.status()).toBe(200);
				await expect(page.locator(family.root)).toBeVisible();
				if (family.cookie) {
					await expect(page.locator(family.root)).toHaveCSS('background-color', 'rgb(40, 29, 66)');
					const close = page.locator('#cn-close-notice');
					await expect(close).toHaveCSS('width', '44px');
					await expect(close).toHaveCSS('height', '44px');
				} else {
					const dismiss = page.locator('#cn-refuse-cookie, #cn-close-notice');
					if (await dismiss.first().isVisible()) await dismiss.first().click();
					else if (await page.locator('#cn-accept-cookie').isVisible()) await page.locator('#cn-accept-cookie').click();
				}
				const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
				expect(overflow).toBeLessThanOrEqual(1);
				if (!capture) return;
				await page.evaluate(async () => {
					await document.fonts.ready;
					for (const image of document.images) image.loading = 'eager';
					await Promise.race([Promise.all([...document.images].map(image => image.decode().catch(() => {}))), new Promise(resolve => setTimeout(resolve, 4_000))]);
				});
				await page.screenshot({ path: join(directory, 'actual.png'), fullPage: !family.cookie, animations: 'disabled' });
				const layout = await page.locator(`${family.root}, ${family.root} h1, .footer`).evaluateAll(elements => elements.map(element => ({ selector: element.className, top: element.getBoundingClientRect().y + scrollY, width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })));
				await writeFile(join(directory, 'actual-layout.json'), `${JSON.stringify(layout, null, 2)}\n`);
			} finally {
				await context.close();
			}
		});
}

test('download landing keeps the Paper widths and links to all six local records', async ({ page }) => {
	const response = await page.goto('/download/');
	expect(response?.status()).toBe(200);
	await page.evaluate(() => document.fonts.ready);
	const hub = page.locator('.downloads-paper');
	const rows = hub.locator('.downloads-paper__row');
	await expect(rows).toHaveCount(6);
	await expect(rows.locator('.downloads-paper__availability').filter({ hasText: /^4 варианта$/u }).first()).toBeAttached();
	await expect(rows.locator('.downloads-paper__availability').filter({ hasText: /^4 вариантов$/u })).toHaveCount(0);
	for (const row of await rows.all()) {
		const program = row.locator('.downloads-paper__program');
		await expect(program).toHaveAttribute('href', /\/distribution\/[^/]+\/$/);
		await expect(program.locator('strong')).toHaveText(/\S/);
	}

	const width = page.viewportSize().width;
	if (width === 1440) {
		expect(await hub.locator('.downloads-paper__hero').boundingBox()).toEqual({ x: 80, y: 153, width: 1280, height: 211 });
		expect(await hub.locator('.downloads-paper__table-head').boundingBox()).toEqual({ x: 81, y: 607, width: 1278, height: 46 });
		expect(await page.locator('#site-footer').boundingBox()).toEqual({ x: 0, y: 1196, width: 1440, height: 415 });
	} else if (width === 390) {
		const description = await hub.locator('.downloads-paper__hero-main > p').boundingBox();
		const formTop = description.y + description.height + 18;
		expect(await hub.locator('.downloads-paper__search label').boundingBox()).toEqual({ x: 20, y: formTop, width: 248, height: 46 });
		expect(await hub.locator('.downloads-paper__search button').boundingBox()).toEqual({ x: 276, y: formTop, width: 94, height: 44 });
		await expect(hub.getByRole('link', { name: 'Все программы' })).toHaveAttribute('href', /\/distribution\/$/);
		const project = rows.filter({ has: page.locator('.downloads-paper__program[href$="/microsoft-project-2021-professional/"]') });
		await expect(project.locator('.downloads-paper__program-preview img')).toHaveAttribute('src', /\/microsoft-project-2021-professional-\d+x\d+\./);
		await expect(hub.getByRole('heading', { name: 'Все дистрибутивы' })).toBeVisible();
	}
});

test('download archives reuse existing covers and keep mobile detail actions on one line', async ({ page }) => {
	for (const route of ['/distribution/', '/download/ofisnye-prilozheniya/']) {
		const response = await page.goto(route);
		expect(response?.status()).toBe(200);
		const cards = page.locator('.distribution-card');
		for (const slug of ['microsoft-project-2021-professional', 'microsoft-visio-2021-professional']) {
			const record = cards.filter({ has: page.locator(`a[href$="/${slug}/"]`) });
			const cover = record.locator('.distribution-card__paper-icon img');
			await expect(cover).toHaveAttribute('src', new RegExp(`/${slug}-\\d+x\\d+\\.`));
			await cover.scrollIntoViewIfNeeded();
			await expect.poll(() => cover.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
		}

		if (page.viewportSize().width !== 390) continue;
		for (const card of await cards.all()) {
			const details = card.locator('.distribution-card__button');
			await expect(details).toHaveAttribute('href', await card.locator('.distribution-card__title a').getAttribute('href'));
			await expect(details.locator('span')).toBeVisible();
			const onSameLine = await details.evaluate((button) => {
				const label = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
				const range = document.createRange();
				range.selectNodeContents(label);
				const text = range.getBoundingClientRect();
				const arrow = button.querySelector('span').getBoundingClientRect();
				return text.top < arrow.bottom && arrow.top < text.bottom;
			});
			expect(onSameLine).toBeTruthy();
		}
		await page.setViewportSize({ width: 320, height: page.viewportSize().height });
		for (const details of await cards.locator('.distribution-card__button').all()) {
			await expect(details.locator('span')).toBeHidden();
			expect((await details.boundingBox()).height).toBeGreaterThanOrEqual(44);
		}
		await page.setViewportSize({ width: 390, height: page.viewportSize().height });
	}
});

test('the Windows 11 article starts its introduction just after the Paper cover', async ({ page }) => {
	const response = await page.goto('/stati/ustanovka-windows-11-bez-interneta-i-akkaunta-microsoft/');
	expect(response?.status()).toBe(200);
	const content = page.locator('.article-paper__content');
	const cover = content.locator('.article-paper__feature');
	const introduction = content.locator(':scope > p').filter({ hasText: 'При установке Windows 11' });
	await expect(cover).toBeVisible();
	await expect(introduction).toBeVisible();
	await expect(introduction.locator('img')).toHaveCount(0);
	await expect(content.getByText(/Подключение к Интернету/).first()).toBeVisible();
	const coverBox = await cover.boundingBox();
	const introBox = await introduction.boundingBox();
	const gap = introBox.y - coverBox.y - coverBox.height;
	expect(gap).toBeGreaterThanOrEqual(0);
	expect(gap).toBeLessThanOrEqual(24);
	const currentCrumb = page.locator('.article-paper__header .breadcrumbs__current > span:visible');
	if (page.viewportSize().width < 768) {
		await expect(currentCrumb).toHaveText('Windows 11');
	} else {
		await expect(currentCrumb).toHaveText('Установка Windows 11 без Интернета и аккаунта Microsoft');
	}
});

test('Office download categories show the list before the published description', async ({ page }) => {
	const introText = 'Выберите установочный файл для нужной версии программы.';
	for (const [slug, category] of [['microsoft-office', 'Microsoft Office'], ['ofisnye-prilozheniya', 'Офисные приложения']]) {
		const response = await page.goto(`/download/${slug}/`);
		expect(response?.status()).toBe(200);
		const intro = page.locator('.distribution-page-head__description');
		await expect(intro).toHaveText(introText);
		const search = page.getByRole('search', { name: 'Поиск дистрибутивов' });
		await expect(search).toBeVisible();
		const activeCategory = page.locator('.distribution-paper-tabs [aria-current="page"]');
		await expect(activeCategory).toHaveText(category);
		const list = page.locator('.distribution-paper-list');
		await expect(list.locator('.distribution-card__title').first()).toBeInViewport();
		const description = page.locator('.distribution-taxonomy__description');
		const positions = await Promise.all([intro, search, activeCategory, list, description].map((element) => element.boundingBox()));
		const [introBox, searchBox, categoryBox, listBox, descriptionBox] = positions;
		expect(searchBox.y - introBox.y - introBox.height).toBeLessThanOrEqual(32);
		expect(searchBox.y).toBeLessThan(categoryBox.y);
		expect(categoryBox.y).toBeLessThan(listBox.y);
		expect(descriptionBox.y).toBeGreaterThan(listBox.y + listBox.height);
		expect((await description.innerText()).trim().length).toBeGreaterThan(introText.length);
	}
});

test('distribution search submits the archive query and preserves the selected category', async ({ page }) => {
	await page.goto('/download/');
	const input = page.getByRole('searchbox', { name: 'Название программы' });
	await input.fill('Office 2099');
	await input.press('Enter');
	await expect(page).toHaveURL(/\/distribution\/\?dist=Office\+2099$/);
	await expect(page.getByRole('heading', { name: 'Ничего не найдено' })).toBeVisible();
	await expect(page.getByText('По запросу «Office 2099»', { exact: false })).toBeVisible();
	await page.getByRole('link', { name: 'Очистить запрос' }).click();
	await expect(page).toHaveURL(/\/distribution\/$/);
	await expect(page.locator('.distribution-card')).toHaveCount(6);
	await page.getByRole('navigation', { name: 'Категории дистрибутивов' }).getByRole('link', { name: 'Microsoft Office' }).click();
	await expect(page.locator('.distribution-paper-tabs [aria-current="page"]')).toHaveText('Microsoft Office');
	await input.fill('Office 2099');
	await input.press('Enter');
	await expect(page).toHaveURL(/\/download\/microsoft-office\/\?dist=Office\+2099$/);
	await page.getByRole('link', { name: 'Очистить запрос' }).click();
	await expect(page).toHaveURL(/\/download\/microsoft-office\/$/);
	await page.goto('/distribution/?dist=Microsoft+Project+2021+Professional');
	await expect(page.locator('.distribution-card')).toHaveCount(1);
	await expect(page.locator('.distribution-card__title a')).toHaveAttribute('href', /\/distribution\/microsoft-project-2021-professional\/$/);
});

test('visitors can read public reviews and must sign in to submit their purchase review', async ({ page }) => {
	await page.goto('/reviews/');
	await expect(page.locator('#all-reviews')).toBeVisible();
	if (page.viewportSize().width >= 768) {
		const intro = page.locator('.reviews-paper__intro');
		const [title, copy, cards] = await Promise.all([
			intro.locator('h1').boundingBox(),
			intro.locator('p').boundingBox(),
			page.locator('.reviews-paper__layout').boundingBox(),
		]);
		expect(copy.y - title.y - title.height).toBeGreaterThanOrEqual(12);
		expect(cards.y - copy.y - copy.height).toBeGreaterThanOrEqual(24);
	}
	await expect(page.getByRole('heading', { name: 'Оставить отзыв' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Войдите в аккаунт' })).toHaveAttribute('href', /\/my-account\/?$/);
	await expect(page.locator('.page-reviews__form')).toHaveCount(0);
});

async function captureDisclosure(page, testInfo, state) {
	if (process.env.ITSOFT_WRITE_MOBILE_DISCLOSURE_CAPTURE !== '1') return;

	const acceptCookies = page.locator('#cn-accept-cookie');
	if (await acceptCookies.isVisible()) await acceptCookies.click();
	await page.evaluate(() => document.fonts.ready);
	await testInfo.attach(state, {
		body: await page.screenshot({ fullPage: true, animations: 'disabled' }),
		contentType: 'image/png',
	});
}

test('Project mobile downloads the disclosed Russian x64 image and keeps all other files available', async ({ page, request, baseURL }, testInfo) => {
	const route = '/distribution/microsoft-project-2021-professional/';
	await page.goto(route);
	const mobile = page.viewportSize().width < 768;
	const card = page.locator('.distribution-mobile-card');
	const picker = page.locator('[data-distribution-picker]');
	const installation = page.locator('#distribution-installation');
	const reviews = page.locator('#product-reviews');
	const otherFiles = card.getByRole('button', { name: 'Другие варианты скачивания' });
	const help = card.getByRole('button', { name: 'Установка и отзывы' });
	const compactBreadcrumbs = page.locator('.distribution-breadcrumbs__compact');
	let directLink;

	if (mobile) {
		await expect(compactBreadcrumbs).toBeVisible();
		await expect(compactBreadcrumbs.locator('[aria-current="page"]')).toHaveText('Дистрибутив');
		await expect(card.locator('.distribution-mobile-card__category img')).toHaveAttribute('src', /\/microsoft-project-2021-professional-\d+x\d+\./);
		const primary = card.getByRole('link', { name: 'Скачать дистрибутив ↓' });
		await expect(primary).toBeVisible();
		await expect(card.getByText('Формат · IMG · Русский · x64')).toBeVisible();
		await expect(primary).toHaveAttribute('href', /\/get-distribution\/\d+\/$/);
		directLink = await primary.getAttribute('href');
		await expect(picker).toBeHidden();
		await expect(installation).toBeHidden();
		await expect(reviews).toBeHidden();
		await expect(otherFiles).toHaveAttribute('aria-expanded', 'false');
		await captureDisclosure(page, testInfo, 'Project mobile summary');
		await otherFiles.press('Enter');
		await expect(otherFiles).toHaveAttribute('aria-expanded', 'true');
		await expect(otherFiles).toBeFocused();
	} else {
		await expect(compactBreadcrumbs).toBeHidden();
		await expect(card).toBeHidden();
		await expect(installation).toBeVisible();
		await expect(reviews).toBeVisible();
		await captureDisclosure(page, testInfo, 'Project desktop');
	}
	await expect(picker).toBeVisible();

	const languageButtons = picker.locator('[data-picker-group="language"] button');
	const architectureButtons = picker.locator('[data-picker-group="architecture"] button');
	const download = picker.locator('[data-picker-download]');
	await expect(languageButtons).toHaveCount(2);
	await expect(architectureButtons).toHaveCount(2);
	const links = new Set();
	for (const language of await languageButtons.all()) {
		await language.click({ timeout: 8_000 });
		await expect(language).toHaveAttribute('aria-pressed', 'true');
		for (const architecture of await architectureButtons.all()) {
			await architecture.click({ timeout: 8_000 });
			await expect(architecture).toHaveAttribute('aria-pressed', 'true');
			await expect(download).toHaveAttribute('href', /\/get-distribution\/\d+\/$/);
			const href = await download.getAttribute('href');
			links.add(href);
			if (directLink && (await language.innerText()) === 'Русский' && (await architecture.innerText()) === 'X64') {
				expect(href).toBe(directLink);
			}
		}
	}
	expect(links.size).toBe(4);

	if (mobile) {
		await otherFiles.press('Space');
		await expect(picker).toBeHidden();
		await help.press('Enter');
		await expect(installation).toBeVisible();
		await expect(reviews).toBeVisible();
		await captureDisclosure(page, testInfo, 'Project mobile installation opened');
		await help.press('Space');
		await expect(installation).toBeHidden();
		await page.goto(`${route}#distribution-instructions-title`);
		await expect(installation).toBeVisible();

		if (['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname)) {
			const redirect = await request.get(directLink, { maxRedirects: 0 });
			expect(redirect.status()).toBe(302);
			const destination = new URL(redirect.headers().location);
			expect(destination.hostname).toBe('officecdn.microsoft.com');
			expect(destination.pathname).toMatch(/\.img$/i);
			await testInfo.attach('Project download response', {
				body: JSON.stringify({ status: redirect.status(), host: destination.hostname, extension: '.img' }, null, 2),
				contentType: 'application/json',
			});
		}
	}
});

test('Returns mobile keeps support first and gives keyboard and direct-link access to full conditions', async ({ page }, testInfo) => {
	const route = '/obmen-i-vozvrat/';
	await page.goto(route);
	const help = page.locator('.returns-paper__help');
	const details = help.getByRole('button', { name: 'Подробные условия возврата' });
	const sections = ['returns-conditions', 'returns-process', 'returns-guarantee'].map((id) => page.locator(`#${id}`));
	await expect(help.getByRole('link', { name: 'Написать на почту' })).toHaveAttribute('href', 'mailto:support@itsoft.ru');

	if (page.viewportSize().width >= 768) {
		await expect(details).toBeHidden();
		for (const section of sections) await expect(section).toBeVisible();
		expect((await sections[0].boundingBox()).y).toBeLessThan((await help.boundingBox()).y);
		await captureDisclosure(page, testInfo, 'Returns desktop');
		return;
	}

	await expect(help.getByRole('heading', { name: 'Обращение по заказу' })).toBeVisible();
	await expect(details).toHaveAttribute('aria-expanded', 'false');
	for (const section of sections) await expect(section).toBeHidden();
	await captureDisclosure(page, testInfo, 'Returns mobile summary');
	await details.press('Enter');
	await expect(details).toHaveAttribute('aria-expanded', 'true');
	await expect(details).toBeFocused();
	for (const section of sections) await expect(section).toBeVisible();
	expect((await help.boundingBox()).y).toBeLessThan((await sections[0].boundingBox()).y);
	await captureDisclosure(page, testInfo, 'Returns mobile conditions opened');
	await details.press('Space');
	for (const section of sections) await expect(section).toBeHidden();

	await page.goto(`${route}#returns-process`);
	await expect(details).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByRole('heading', { name: 'Как оформить обмен или возврат' })).toBeInViewport();
});
