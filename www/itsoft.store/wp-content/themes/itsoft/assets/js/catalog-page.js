class CatalogSidebarToggle {
	constructor(root) {
		this.root = root;
		this.button = root.querySelector('.catalog-sidebar__toggle');
		this.label = root.querySelector('.catalog-sidebar__toggle-label');
		this.settings = window.ITSOFT_CATALOG_PAGE || {};
	}

	init(signal) {
		if (!this.button) {
			return;
		}

		this.button.addEventListener('click', () => this.toggle());
		document.addEventListener('keydown', (event) => {
			if (event.key === 'Escape') {
				this.toggle(false);
			}
		}, { signal });
	}

	toggle(force) {
		const isExpanded = this.button.getAttribute('aria-expanded') === 'true';
		const nextState = typeof force === 'boolean' ? force : !isExpanded;

		this.button.setAttribute('aria-expanded', String(nextState));
		this.root.classList.toggle('catalog-sidebar--open', nextState);

		if (this.label && !this.root.closest('.catalog--microsoft-office')) {
			const i18n = this.settings.i18n || {};
			this.label.textContent = nextState
				? (i18n.closeCategories || 'Скрыть категории')
				: (i18n.openCategories || 'Открыть категории');
		}
	}
}

class CatalogCategoryTree {
	constructor(root) {
		this.root = root;
		this.toggles = [...root.querySelectorAll('.catalog-tree__toggle')];
	}

	init() {
		this.toggles.forEach((toggle) => {
			toggle.addEventListener('click', (event) => {
				event.preventDefault();
				event.stopPropagation();

				const item = toggle.closest('.catalog-tree__item--has-children');
				if (!item) return;

				const nextState = item.getAttribute('aria-expanded') !== 'true';
				this.closeSiblings(item);
				this.setExpanded(item, toggle, nextState);
			});
		});
	}

	closeSiblings(item) {
		const list = item.parentElement;
		if (!list) return;

		[...list.children].forEach((sibling) => {
			if (sibling === item || !sibling.classList.contains('catalog-tree__item--has-children')) return;
			const toggle = sibling.querySelector(':scope > .catalog-tree__row > .catalog-tree__toggle');
			this.setExpanded(sibling, toggle, false);
		});
	}

	setExpanded(item, toggle, expanded) {
		item.setAttribute('aria-expanded', String(expanded));
		if (toggle) toggle.setAttribute('aria-expanded', String(expanded));
	}
}

class CatalogGridLoader {
	constructor(root, settings = {}) {
		this.root = root;
		this.list = root.querySelector('.catalog-grid__list');
		this.button = root.querySelector('.catalog-grid__more');
		this.status = root.querySelector('.catalog-grid__status');
		this.sentinel = root.querySelector('.catalog-grid__sentinel');

		const defaults = {
			currentPage: 1,
			maxPages: 1,
			i18n: {
				loading: 'Loading products…',
				errorTitle: 'Unable to load products',
				errorBody: 'Please try again. Your search has been preserved.',
				retry: 'Try again',
				completed: 'You have viewed all products.',
				loadMore: 'Load more',
			},
		};

		this.settings = {
			...defaults,
			...settings,
			i18n: {
				...defaults.i18n,
				...(settings.i18n || {}),
			},
		};

		this.currentPage = parseInt(root.dataset.currentPage || this.settings.currentPage, 10) || 1;
		this.maxPages = parseInt(root.dataset.maxPages || this.settings.maxPages, 10) || 1;
		this.isLoading = false;
		this.manualMode = false;
		this.observer = null;
		this.locationKey = `${window.location.pathname}${window.location.search}`;
	}

	init() {
		if (!this.list) {
			return;
		}

		this.root.addEventListener('click', (event) => {
			const productLink = event.target.closest('.catalog-card__link, .catalog-card__image-link');
			if (productLink) {
				this.saveNavigationSnapshot();
			}
		});

		const restored = this.restoreNavigationSnapshot();

		if (this.button) {
			this.button.addEventListener('click', () => this.fetchNextPage());
			this.button.textContent = this.settings.i18n.loadMore;
		}

		if (restored) {
			this.restoreScrollPosition(restored.scrollY);
		}

		if (this.currentPage >= this.maxPages) {
			this.finish(Boolean(restored?.completed));
			return;
		}

		if ('IntersectionObserver' in window && this.sentinel) {
			this.observer = new IntersectionObserver(
				(entries) => {
					entries.forEach((entry) => {
						if (entry.isIntersecting) {
							this.fetchNextPage();
						}
					});
				},
				{
					rootMargin: '300px 0px',
				}
			);

			this.observer.observe(this.sentinel);
		} else {
			this.enableManualMode();
		}
	}

	saveNavigationSnapshot() {
		const storageKey = `itsoft-catalog:${this.locationKey}`;
		const snapshot = {
			locationKey: this.locationKey,
			currentPage: this.currentPage,
			maxPages: this.maxPages,
			scrollY: window.scrollY,
			listHtml: this.list.innerHTML,
			completed: this.currentPage >= this.maxPages && Boolean(this.status?.textContent.trim()),
		};

		try {
			sessionStorage.setItem(storageKey, JSON.stringify(snapshot));
			history.replaceState(
				{ ...(history.state || {}), itsoftCatalogSnapshotKey: storageKey },
				document.title,
				window.location.href
			);
		} catch (error) {
			// Browsing still works if storage is unavailable or full.
		}
	}

	restoreNavigationSnapshot() {
		const storageKey = history.state?.itsoftCatalogSnapshotKey;
		if (!storageKey) {
			return null;
		}

		try {
			const snapshot = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
			if (!snapshot || snapshot.locationKey !== this.locationKey || !snapshot.listHtml) {
				return null;
			}

			this.list.innerHTML = snapshot.listHtml;
			this.currentPage = Math.min(
				parseInt(snapshot.currentPage, 10) || 1,
				this.maxPages
			);
			this.root.dataset.currentPage = String(this.currentPage);
			return snapshot;
		} catch (error) {
			return null;
		}
	}

	restoreScrollPosition(scrollY) {
		if (!Number.isFinite(Number(scrollY))) {
			return;
		}

		if ('scrollRestoration' in history) {
			history.scrollRestoration = 'manual';
		}

		window.requestAnimationFrame(() => {
			window.requestAnimationFrame(() => window.scrollTo(0, Number(scrollY)));
		});
	}

	enableManualMode() {
		if (this.manualMode) {
			return;
		}

		this.manualMode = true;
		this.root.classList.add('catalog-grid--manual');

		if (this.button) {
			this.button.hidden = false;
			this.button.disabled = false;
		}
	}

	setStatus(message = '', isError = false) {
		if (!this.status) {
			return;
		}

		this.status.textContent = message;
		this.status.dataset.state = message ? (isError ? 'error' : 'info') : '';
	}

	clearErrorState() {
		this.root.classList.remove('catalog-grid--error');
		if (this.button) {
			this.button.textContent = this.settings.i18n.loadMore;
		}
	}

	setErrorState() {
		this.root.classList.add('catalog-grid--error');
		if (this.status) {
			const title = document.createElement('strong');
			const body = document.createElement('span');
			title.className = 'catalog-grid__error-title';
			body.className = 'catalog-grid__error-body';
			title.textContent = this.settings.i18n.errorTitle;
			body.textContent = this.settings.i18n.errorBody;
			this.status.replaceChildren(title, body);
			this.status.dataset.state = 'error';
		}
		if (this.button) {
			this.button.textContent = this.settings.i18n.retry;
			this.button.hidden = false;
			this.button.disabled = false;
		}
	}

	setLoadingState(state) {
		this.isLoading = state;
		this.root.classList.toggle('catalog-grid--loading', state);

		if (this.button) {
			if (this.manualMode) {
				this.button.disabled = state;
			} else if (!state) {
				this.button.hidden = true;
			}
		}
	}

	fetchNextPage() {
		if (this.isLoading || this.currentPage >= this.maxPages) {
			if (this.currentPage >= this.maxPages) {
				this.finish(true);
			}

			return;
		}

		if (!this.manualMode && this.button) {
			this.button.hidden = true;
		}

		this.clearErrorState();
		this.setLoadingState(true);
		this.setStatus(this.settings.i18n.loading);

		const nextPage = this.currentPage + 1;
		const url = new URL(window.location.href);
		url.searchParams.set('paged', String(nextPage));

		fetch(url.toString(), {
			credentials: 'same-origin',
			headers: {
				'X-Requested-With': 'XMLHttpRequest',
			},
		})
			.then((response) => {
				if (!response.ok) {
					throw new Error('Network error');
				}
				return response.text();
			})
			.then((html) => {
				this.appendProducts(html);
			})
			.catch(() => {
				this.handleError();
			})
			.finally(() => {
				this.setLoadingState(false);
			});
	}

	appendProducts(html) {
		const parser = new DOMParser();
		const doc = parser.parseFromString(html, 'text/html');
		const nextList = doc.querySelector('.catalog-grid__list');

		if (!nextList || !nextList.children.length) {
			this.finish(true);
			return;
		}

		const fragment = document.createDocumentFragment();

		Array.from(nextList.children).forEach((child) => {
			fragment.appendChild(child);
		});

		this.list.appendChild(fragment);

		this.currentPage += 1;
		this.root.dataset.currentPage = String(this.currentPage);
		this.clearErrorState();
		this.setStatus('');

		if (this.currentPage >= this.maxPages) {
			this.finish(true);
		}
	}

	handleError() {
		this.enableManualMode();
		this.setErrorState();
	}

	finish(showMessage = false) {
		if (this.observer && this.sentinel) {
			this.observer.unobserve(this.sentinel);
		}

		if (this.sentinel) {
			this.sentinel.remove();
		}

		if (this.button) {
			this.button.hidden = true;
			this.button.disabled = true;
		}

		if (showMessage) {
			this.setStatus(this.settings.i18n.completed);
		} else {
			this.setStatus('');
		}
	}
}

class CatalogSearch {
	constructor(form) {
		this.form = form;
		this.input = form.querySelector('.catalog-filters__input');
		this.root = form.closest('.catalog');
		this.error = this.root.querySelector('.catalog-search-error');
	}

	init() {
		if (!this.form || !this.input) {
			return;
		}

		this.form.addEventListener('submit', (event) => this.handleSubmit(event));
	}

	async handleSubmit(event) {
		if (!this.error) return;
		event.preventDefault();
		const url = new URL(this.form.action);
		const query = this.input.value.trim();
		const params = new URLSearchParams(new FormData(this.form));
		if (query) {
			params.set('s', query);
		} else {
			params.delete('s');
		}
		url.search = params.toString();

		this.request?.abort();
		const request = new AbortController();
		this.request = request;
		this.root.setAttribute('aria-busy', 'true');

		try {
			const response = await fetch(url, { credentials: 'same-origin', signal: request.signal });
			if (!response.ok) throw new Error('Catalogue results could not be loaded.');

			const markup = await response.text();
			const responseDocument = new DOMParser().parseFromString(markup, 'text/html');
			const receivedCatalog = responseDocument.querySelector('main.catalog');
			if (!receivedCatalog) {
				window.location.assign(response.url || url.href);
				return;
			}

			const nextUrl = response.url || url.href;
			if (nextUrl !== window.location.href) {
				window.history.pushState(null, '', nextUrl);
				if (!catalogSearchHistoryBound) {
					window.addEventListener('popstate', () => window.location.reload());
					catalogSearchHistoryBound = true;
				}
			}
			if (responseDocument.title) document.title = responseDocument.title;
			this.root.replaceWith(receivedCatalog);
			initCatalog(receivedCatalog);
			const title = receivedCatalog.querySelector('.catalog__title');
			title?.setAttribute('tabindex', '-1');
			title?.focus({ preventScroll: true });
			window.scrollTo(0, 0);
		} catch (error) {
			if (error.name === 'AbortError') return;
			this.input.value = query;
			this.root.classList.add('catalog--search-error');
			this.root.querySelector('.catalog__title').textContent = this.error.dataset.searchTitle;
			this.error.hidden = false;
			this.error.querySelector('button').focus({ preventScroll: true });
		} finally {
			if (this.request === request) this.root.removeAttribute('aria-busy');
		}
	}
}

class CatalogOrdering {
	constructor(root) {
		this.root = root;
		this.form = root.querySelector('.woocommerce-ordering');
		this.select = root.querySelector('select.orderby');
		this.button = null;
		this.label = null;
		this.menu = null;
		this.items = [];
		this.activeIndex = 0;
	}

	init(signal) {
		if (!this.form || !this.select || this.select.dataset.catalogSortReady === 'true') {
			return;
		}

		this.select.dataset.catalogSortReady = 'true';
		this.root.classList.add('catalog-ordering--enhanced');
		this.build();
		this.sync();

		this.button.addEventListener('click', () => this.toggle());
		this.button.addEventListener('keydown', (event) => this.handleButtonKeydown(event));
		this.menu.addEventListener('keydown', (event) => this.handleMenuKeydown(event));
		this.select.addEventListener('change', () => this.sync());

		document.addEventListener('click', (event) => {
			if (!this.root.contains(event.target)) {
				this.close();
			}
		}, { signal });

		document.addEventListener('keydown', (event) => {
			if (event.key === 'Escape' && this.isOpen()) {
				event.preventDefault();
				this.close(true);
			}
		}, { signal });
	}

	build() {
		const wrapper = document.createElement('div');
		wrapper.className = 'catalog-sort';

		this.button = document.createElement('button');
		this.button.className = 'catalog-sort__button';
		this.button.type = 'button';
		this.button.setAttribute('aria-haspopup', 'listbox');
		this.button.setAttribute('aria-expanded', 'false');
		this.button.setAttribute('aria-label', 'Сортировка');

		this.label = document.createElement('span');
		this.label.className = 'catalog-sort__label';
		this.button.appendChild(this.label);

		const chevron = document.createElement('span');
		chevron.className = 'catalog-sort__chevron';
		chevron.setAttribute('aria-hidden', 'true');
		chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 6.25L8 9.75L11.5 6.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>';
		this.button.appendChild(chevron);

		this.menu = document.createElement('div');
		this.menu.className = 'catalog-sort__menu';
		this.menu.id = `catalog-sort-options-${CatalogOrdering.instanceCount += 1}`;
		this.menu.setAttribute('role', 'listbox');
		this.menu.setAttribute('aria-label', this.select.getAttribute('aria-label') || 'Сортировка');
		this.menu.hidden = true;
		this.button.setAttribute('aria-controls', this.menu.id);

		const sheetHeader = document.createElement('div');
		sheetHeader.className = 'catalog-sort__sheet-header';
		sheetHeader.innerHTML = '<span class="catalog-sort__sheet-handle" aria-hidden="true"></span><strong>Сортировка</strong>';
		const closeButton = document.createElement('button');
		closeButton.className = 'catalog-sort__close';
		closeButton.type = 'button';
		closeButton.setAttribute('aria-label', 'Закрыть сортировку');
		closeButton.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" /></svg>';
		closeButton.addEventListener('click', () => this.close(true));
		sheetHeader.appendChild(closeButton);
		this.menu.appendChild(sheetHeader);

		const labels = {
			menu_order: 'Рекомендуемые',
			popularity: 'По популярности',
			date: 'Сначала новые',
			price: 'Сначала дешевле',
			'price-desc': 'Сначала дороже',
		};

		Array.from(this.select.options).forEach((option, index) => {
			const item = document.createElement('button');
			item.className = 'catalog-sort__option';
			item.type = 'button';
			item.tabIndex = -1;
			item.dataset.value = option.value;
			item.setAttribute('role', 'option');
			item.setAttribute('aria-selected', 'false');

			const text = document.createElement('span');
			text.textContent = labels[option.value] || option.textContent.trim();
			item.appendChild(text);

			const check = document.createElement('span');
			check.className = 'catalog-sort__check';
			check.setAttribute('aria-hidden', 'true');
			check.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="m5 12 4 4L19 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" /></svg>';
			item.appendChild(check);

			item.addEventListener('click', () => this.choose(index));
			this.menu.appendChild(item);
			this.items.push(item);
		});

		wrapper.append(this.button, this.menu);
		this.form.appendChild(wrapper);
	}

	isOpen() {
		return this.button && this.button.getAttribute('aria-expanded') === 'true';
	}

	open() {
		this.menu.hidden = false;
		this.button.setAttribute('aria-expanded', 'true');
		this.root.classList.add('is-open');
		window.requestAnimationFrame(() => this.items[this.activeIndex]?.focus());
	}

	close(returnFocus = false) {
		if (!this.button || !this.menu) {
			return;
		}
		this.menu.hidden = true;
		this.button.setAttribute('aria-expanded', 'false');
		this.root.classList.remove('is-open');
		if (returnFocus) {
			this.button.focus();
		}
	}

	toggle() {
		if (this.isOpen()) {
			this.close();
		} else {
			this.open();
		}
	}

	sync() {
		const selectedIndex = Math.max(0, this.select.selectedIndex);
		const selectedOption = this.select.options[selectedIndex];
		this.activeIndex = selectedIndex;
		const labels = {
			menu_order: 'Рекомендуемые',
			popularity: 'По популярности',
			date: 'Сначала новые',
			price: 'Сначала дешевле',
			'price-desc': 'Сначала дороже',
		};
		this.label.textContent = selectedOption ? (labels[selectedOption.value] || selectedOption.textContent.trim()) : '';
		this.button.toggleAttribute('data-default-order', selectedOption?.value === 'menu_order');
		this.button.setAttribute('aria-label', this.label.textContent ? `Сортировка: ${this.label.textContent}` : 'Сортировка');
		this.items.forEach((item, index) => {
			item.setAttribute('aria-selected', String(index === selectedIndex));
		});
	}

	choose(index) {
		const item = this.items[index];
		if (!item) {
			return;
		}

		this.form.querySelectorAll('input[name="paged"]').forEach((input) => input.remove());
		this.select.value = item.dataset.value;
		this.sync();
		this.close();
		this.select.dispatchEvent(new Event('change', { bubbles: true }));
	}

	focusItem(index) {
		this.activeIndex = (index + this.items.length) % this.items.length;
		this.items[this.activeIndex]?.focus();
	}

	handleButtonKeydown(event) {
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
			return;
		}

		event.preventDefault();
		this.open();
		if (event.key === 'Home') this.focusItem(0);
		if (event.key === 'End') this.focusItem(this.items.length - 1);
		if (event.key === 'ArrowUp') this.focusItem(this.activeIndex - 1);
		if (event.key === 'ArrowDown') this.focusItem(this.activeIndex);
	}

	handleMenuKeydown(event) {
		const focusedIndex = this.items.indexOf(document.activeElement);
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			this.focusItem(focusedIndex + (event.key === 'ArrowDown' ? 1 : -1));
		}
		if (event.key === 'Home' || event.key === 'End') {
			event.preventDefault();
			this.focusItem(event.key === 'Home' ? 0 : this.items.length - 1);
		}
	}
}

CatalogOrdering.instanceCount = 0;
let catalogControls;
let catalogSearchHistoryBound = false;

function initCatalog(root) {
	if (!root) return;
	catalogControls?.abort();
	catalogControls = new AbortController();
	const { signal } = catalogControls;
	const sidebar = root.querySelector('[data-catalog-sidebar]');
	if (sidebar) {
		new CatalogSidebarToggle(sidebar).init(signal);
		const categoryTree = sidebar.querySelector('.catalog-tree');
		if (categoryTree) new CatalogCategoryTree(categoryTree).init();
	}

	const grid = root.querySelector('[data-catalog-grid]');
	if (grid && grid.dataset.paginationMode !== 'pages') {
		new CatalogGridLoader(grid, window.ITSOFT_CATALOG_PAGE || {}).init();
	}

	const searchForm = root.querySelector('.catalog-filters__search');
	if (searchForm) {
		new CatalogSearch(searchForm).init();
	}

	root.querySelectorAll('.catalog-filters__ordering').forEach((ordering) => {
		new CatalogOrdering(ordering).init(signal);
	});
	root.dispatchEvent(new CustomEvent('itsoft:catalog-ready', { bubbles: true, detail: { signal } }));
}

document.addEventListener('DOMContentLoaded', () => initCatalog(document.querySelector('main.catalog')));

