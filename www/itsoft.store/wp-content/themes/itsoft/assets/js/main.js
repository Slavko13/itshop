document.addEventListener('DOMContentLoaded', () => {
	/* Paper 8.04: keep the Cookie Notice plugin logic, but own its exact copy. */
	const cookieNotice = document.querySelector('#cookie-notice');
	if (cookieNotice) {
		const cookieName = 'cookie_notice_accepted';
		const secure = window.location.protocol === 'https:' ? '; Secure' : '';
		const section = window.location.pathname.split('/')[1];
		const usesSectionCookie = window.location.hostname === 'localhost' && /^[\w-]+$/.test(section);
		const removeSectionCookie = () => {
			document.cookie = `${cookieName}=; Max-Age=0; Path=/${section}; SameSite=Lax${secure}`;
		};
		if (usesSectionCookie) {
			// Remove the older section-scoped decision once a site-wide decision exists.
			const savedDecisions = document.cookie.split(';').filter((cookie) => cookie.trim().startsWith(`${cookieName}=`));
			if (savedDecisions.length > 1) removeSectionCookie();
		}
		document.addEventListener('setCookieNotice', ({ detail }) => {
			if (!['true', 'false'].includes(detail?.value) || detail.data?.globalCookie) return;
			if (!(detail.expires instanceof Date) || !Number.isFinite(detail.expires.getTime())) return;
			document.cookie = `${cookieName}=${detail.value}; Expires=${detail.expires.toUTCString()}; Path=/; SameSite=Lax${secure}`;
			if (usesSectionCookie) removeSectionCookie();
		});

		const copy = cookieNotice.querySelector('.cn-text-container');
		const accept = cookieNotice.querySelector('#cn-accept-cookie, .cn-set-cookie[data-cookie-set="accept"]');
		if (copy) {
			copy.innerHTML = 'Сайт использует cookie-файлы, чтобы сделать ваше пребывание на нем максимально удобным. К сайту подключен сервис веб-аналитики Яндекс.Метрика, использующий cookie-файлы. Оставаясь на сайте, вы даете свое <a href="/terms/">согласие на обработку персональных данных</a> в порядке, указанном в <a href="/privacy/">Политике обработки персональных данных</a>';
		}
		if (accept) {
			accept.textContent = 'Соглашаюсь';
			accept.setAttribute('aria-label', 'Соглашаюсь');
			cookieNotice.querySelectorAll('.cn-buttons-container .cn-button').forEach((button) => {
				if (button !== accept) button.hidden = true;
			});
		}
	}

	document.querySelectorAll('form[role="search"]').forEach((form) => {
		const field = form.querySelector('[name="s"]');
		if (!field) return;

		field.addEventListener('input', () => field.setCustomValidity(''));
		form.addEventListener('submit', (event) => {
			field.value = field.value.trim();
			if (field.value) return;

			event.preventDefault();
			field.setCustomValidity('Введите название программы или лицензии');
			field.reportValidity();
			field.focus();
		});
	});

	const copyTextFallback = (value) => new Promise((resolve, reject) => {
		const textarea = document.createElement('textarea');
		textarea.value = value;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.left = '0';
		textarea.style.top = '0';
		textarea.style.opacity = '0';
		document.body.appendChild(textarea);
		textarea.focus();
		textarea.select();
		textarea.setSelectionRange(0, textarea.value.length);

		try {
			document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
		} catch (error) {
			reject(error);
		} finally {
			textarea.remove();
		}
	});

	const copyText = (value) => {
		if (navigator.clipboard && window.isSecureContext) {
			return navigator.clipboard.writeText(value).catch(() => copyTextFallback(value));
		}

		return copyTextFallback(value);
	};

	document.querySelectorAll('code').forEach((codeEl) => {
		if (codeEl.closest('[data-license-control]') || codeEl.querySelector('.code__copy')) return;

		const button = document.createElement('button');
		button.className = 'code__copy';
		button.type = 'button';
		button.setAttribute('aria-label', 'Скопировать код');
		button.setAttribute('title', 'Скопировать код');

		button.addEventListener('click', () => {
			const value = codeEl.dataset.copyValue || codeEl.textContent.trim();
			if (!value || button.disabled) return;

			button.disabled = true;
			button.classList.remove('is-copied', 'is-error');

			copyText(value).then(() => {
				button.classList.add('is-copied');
				button.setAttribute('aria-label', 'Скопировано');
				button.setAttribute('title', 'Скопировано');
			}).catch(() => {
				button.classList.add('is-error');
				button.setAttribute('aria-label', 'Не удалось скопировать');
				button.setAttribute('title', 'Не удалось скопировать');
			}).finally(() => {
				button.disabled = false;
				window.setTimeout(() => {
					button.classList.remove('is-copied', 'is-error');
					button.setAttribute('aria-label', 'Скопировать код');
					button.setAttribute('title', 'Скопировать код');
				}, 1800);
			});
		});

		codeEl.appendChild(button);
	});

	const licenseLabels = () => {
		const isEnglish = document.documentElement.lang.toLowerCase().startsWith('en')
			|| document.documentElement.classList.contains('translated-ltr')
			|| document.cookie.split(';').some((item) => item.trim().startsWith('googtrans=/ru/en'));

		return isEnglish
			? { show: 'Show', hide: 'Hide', copy: 'Copy', copied: 'Copied', success: 'License key copied', error: 'Could not copy the key' }
			: { show: 'Показать', hide: 'Скрыть', copy: 'Скопировать', copied: 'Скопировано', success: 'Ключ скопирован', error: 'Не удалось скопировать' };
	};

	document.querySelectorAll('[data-license-control]').forEach((control) => {
		if (control.dataset.licenseControlReady === 'true') return;

		const output = control.querySelector('[data-license-value]');
		const reveal = control.querySelector('[data-license-reveal]');
		const copy = control.querySelector('[data-license-copy]');
		const feedback = control.querySelector('[data-license-feedback]');
		if (!output) return;

		control.dataset.licenseControlReady = 'true';

		if (reveal) {
			reveal.addEventListener('click', () => {
				const labels = licenseLabels();
				const isOpen = reveal.getAttribute('aria-pressed') === 'true';
				output.textContent = isOpen ? output.dataset.masked : output.dataset.value;
				reveal.setAttribute('aria-pressed', isOpen ? 'false' : 'true');
				reveal.textContent = isOpen ? labels.show : labels.hide;
			});
		}

		if (copy) {
			copy.addEventListener('click', () => {
				const labels = licenseLabels();
				copyText(output.dataset.value).then(() => {
					document.dispatchEvent(new CustomEvent('itsoft:license-copied'));
					if (feedback) feedback.textContent = labels.success;
					copy.textContent = labels.copied;
					window.setTimeout(() => {
						copy.textContent = licenseLabels().copy;
						if (feedback) feedback.textContent = '';
					}, 1800);
				}).catch(() => {
					if (feedback) feedback.textContent = labels.error;
				});
			});
		}
	});

    (() => {
        // Main Header Search
        const headerSearch = document.querySelector('.header-main__search');
        if (headerSearch) {
            const openBtns = document.querySelectorAll('.header-main__row .search__mobile-button'); // Only buttons in main header
            const closeBtn = headerSearch.querySelector('.search__mobile-close');
            const searchInput = headerSearch.querySelector('.search__input');
            const searchSubmit = headerSearch.querySelector('.search__submit');
            const updateSearchSubmit = () => { searchSubmit.disabled = !searchInput.value.trim(); };
            searchInput.addEventListener('input', updateSearchSubmit);
    
            if (openBtns.length) {
                openBtns.forEach(btn => {
                    btn.addEventListener('click', e => {
                        e.stopPropagation();
                        headerSearch.classList.add('active');
						document.body.classList.add('header-search-open');
						btn.setAttribute('aria-expanded', 'true');
						updateSearchSubmit();
						window.requestAnimationFrame(() => searchInput.focus());
                    });
                });
            }

			const closeSearch = () => {
				headerSearch.classList.remove('active');
				document.body.classList.remove('header-search-open');
				openBtns.forEach(btn => btn.setAttribute('aria-expanded', 'false'));
				searchInput.blur();
				searchInput.setAttribute('aria-expanded', 'false');
				headerSearch.querySelectorAll('.search-suggestions--open').forEach((list) => list.classList.remove('search-suggestions--open'));
				searchInput.removeAttribute('aria-activedescendant');
			};

            if (closeBtn) {
                closeBtn.addEventListener('click', e => {
                    e.stopPropagation();
					closeSearch();
					openBtns[0]?.focus();
                });
            }

			headerSearch.addEventListener('keydown', event => {
				if (event.key !== 'Escape' || !headerSearch.classList.contains('active')) return;

				event.preventDefault();
				closeSearch();
				openBtns[0]?.focus();
			});

			document.addEventListener('pointerdown', event => {
				if (headerSearch.classList.contains('active') && !headerSearch.contains(event.target)) closeSearch();
			});
        }

        // Catalog Nav Mobile Search
        const catalogSearch = document.querySelector('.catalog-nav__search');
        if (catalogSearch) {
            const openBtn = document.querySelector('.catalog-nav__mobile-search-btn');
            const closeBtn = document.querySelector('.catalog-nav__search-close');

            if (openBtn) {
                openBtn.addEventListener('click', e => {
                    e.stopPropagation();
                    catalogSearch.classList.add('active');
                });
            }

            if (closeBtn) {
                closeBtn.addEventListener('click', e => {
                    e.stopPropagation();
                    catalogSearch.classList.remove('active');
                });
            }
        }
    })();

	const desktopMenuHover = window.matchMedia('(min-width: 1025px) and (any-hover: hover)');
	let closeActiveHeaderMenu = null;

	const isDesktopMouseClick = (event) => desktopMenuHover.matches && event.detail > 0
		&& (event.pointerType ? event.pointerType === 'mouse' : !event.sourceCapabilities?.firesTouchEvents);

	function bindHeaderMenu(trigger, panel, show, hide) {
		let closeTimer;
		const isOpen = () => trigger.getAttribute('aria-expanded') === 'true';
		const close = () => {
			window.clearTimeout(closeTimer);
			if (closeActiveHeaderMenu === close) closeActiveHeaderMenu = null;
			if (isOpen()) hide();
		};
		const open = () => {
			window.clearTimeout(closeTimer);
			if (closeActiveHeaderMenu !== close) closeActiveHeaderMenu?.();
			closeActiveHeaderMenu = close;
			if (!isOpen()) show();
		};

		for (const element of [trigger, panel]) {
			element.addEventListener('pointerenter', (event) => {
				if (!desktopMenuHover.matches || event.pointerType !== 'mouse') return;
				window.clearTimeout(closeTimer);
				if (element === trigger) open();
			});
			element.addEventListener('pointerleave', (event) => {
				if (!desktopMenuHover.matches || event.pointerType !== 'mouse' || !isOpen()) return;
				if (trigger.contains(event.relatedTarget) || panel.contains(event.relatedTarget)) return;
				window.clearTimeout(closeTimer);
				// Both menus are separated from their header buttons by a visual gap.
				closeTimer = window.setTimeout(() => {
					if (!trigger.matches(':hover') && !panel.matches(':hover') && !panel.contains(document.activeElement)) close();
				}, 280);
			});
		}

		return { open, close, isOpen };
	}

	(() => {
		const help = document.querySelector('.header-help');
		const toggle = help?.querySelector('.header-help__toggle');
		const panel = help?.querySelector('.header-help__menu');

		if (!toggle || !panel) return;

		const menu = bindHeaderMenu(toggle, panel, () => {
			help.classList.add('is-open');
			document.body.classList.add('header-help-open');
			toggle.setAttribute('aria-expanded', 'true');
		}, () => {
			help.classList.remove('is-open');
			document.body.classList.remove('header-help-open');
			toggle.setAttribute('aria-expanded', 'false');
		});
		toggle.addEventListener('click', event => {
			if (!menu.isOpen() || isDesktopMouseClick(event)) menu.open();
			else menu.close();
		});

		const dismiss = () => {
			menu.close();
			toggle.focus();
		};
		help.querySelector('.header-help__close')?.addEventListener('click', dismiss);

		document.addEventListener('keydown', event => {
			if (event.key === 'Escape' && menu.isOpen()) dismiss();
		});

		document.addEventListener('pointerdown', event => {
			if (!help.contains(event.target)) menu.close();
		});
	})();

    // Catalog button functionality
    const catalogBtn = document.querySelector('.catalog-btn');
    const popNav     = document.querySelector('.catalog__nav');
	const catalogTriggers = [catalogBtn, ...document.querySelectorAll('.mobile-nav__burger')].filter(Boolean);
	let lastCatalogTrigger = null;
    const mobileHelpToggle = popNav?.querySelector('.catalog-nav__help-toggle');
    mobileHelpToggle?.addEventListener('click', () => {
        popNav.classList.add('has-open-help');
        mobileHelpToggle.setAttribute('aria-expanded', 'true');
        popNav.querySelector('.header-help__close')?.focus();
    });
    const positionCatalogMenu = () => {
        if (!catalogBtn || !popNav) return;

        if (window.innerWidth <= 1024) {
            popNav.style.removeProperty('left');
            popNav.style.removeProperty('right');
            popNav.style.removeProperty('width');
            return;
        }

        const container = document.querySelector('.header-main__row.grid-container');
        if (!container) return;

        const containerRect = container.getBoundingClientRect();
        const btnRect = catalogBtn.getBoundingClientRect();
		const expandedWidth = popNav.classList.contains('has-open-branch') ? 800 : 272;
        const menuWidth = Math.min(expandedWidth, containerRect.width);
        const desiredLeft = btnRect.left - containerRect.left - 17;
        const maxLeft = Math.max(0, containerRect.width - menuWidth);
        const menuLeft = Math.min(Math.max(0, desiredLeft), maxLeft);

        popNav.style.left = menuLeft + 'px';
        popNav.style.right = 'auto';
        popNav.style.width = menuWidth + 'px';
    };

    if (catalogBtn && popNav) {
		const menu = bindHeaderMenu(catalogBtn, popNav, () => {
			popNav.classList.add('active');
			catalogBtn.classList.add('active');
			catalogTriggers.forEach((button) => {
				button.setAttribute('aria-expanded', 'true');
				if (button.classList.contains('mobile-nav__burger')) button.setAttribute('aria-label', 'Закрыть каталог');
			});
			document.body.classList.add('catalog-menu-open');
			document.body.classList.toggle('no-scroll', window.innerWidth <= 1024);
			positionCatalogMenu();
		}, () => {
			popNav.classList.remove('active');
			popNav.querySelector('.catalog-nav__parent-item.open')?.classList.remove('open');
			popNav.querySelector('.catalog-nav__toggle-btn[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
			popNav.classList.remove('has-open-branch', 'has-open-help');
			mobileHelpToggle?.setAttribute('aria-expanded', 'false');
			catalogBtn.classList.remove('active');
			catalogBtn.setAttribute('aria-expanded', 'false');
			document.querySelectorAll('.mobile-nav__burger').forEach((button) => {
				button.setAttribute('aria-expanded', 'false');
				button.setAttribute('aria-label', 'Открыть каталог');
			});
			document.body.classList.remove('no-scroll');
			document.body.classList.remove('catalog-menu-open');
			document.body.style.overflowY = '';
			lastCatalogTrigger = null;
		});
		const dismissCatalog = () => {
			const returnTarget = lastCatalogTrigger || catalogBtn;
			menu.close();
			returnTarget.focus();
		};

		catalogTriggers.forEach((trigger) => trigger.addEventListener('click', (event) => {
			lastCatalogTrigger = trigger;
			if (menu.isOpen() && !isDesktopMouseClick(event)) {
				dismissCatalog();
				return;
			}
			menu.open();
			if (window.innerWidth <= 1024) {
				window.requestAnimationFrame(() => {
					popNav.querySelector('.catalog-nav__close')?.focus();
				});
			}
		}));

		popNav.querySelectorAll('[data-catalog-close]').forEach((button) => {
			button.addEventListener('click', dismissCatalog);
		});

		document.addEventListener('keydown', (event) => {
			if (!popNav.classList.contains('active')) return;

			if ('Escape' === event.key) {
				dismissCatalog();
				return;
			}

			if ('Tab' === event.key && window.innerWidth <= 1024) {
				const focusable = [...popNav.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
					.filter((element) => element.offsetParent !== null);
				if (!focusable.length) return;
				const first = focusable[0];
				const last = focusable[focusable.length - 1];
				if (event.shiftKey && document.activeElement === first) {
					event.preventDefault();
					last.focus();
				} else if (!event.shiftKey && document.activeElement === last) {
					event.preventDefault();
					first.focus();
				} else if (!popNav.contains(document.activeElement)) {
					event.preventDefault();
					first.focus();
				}
			}
		});

		document.addEventListener('pointerdown', (event) => {
			if (!popNav.classList.contains('active')) return;
			if (popNav.contains(event.target) || catalogBtn.contains(event.target)) return;
			if (event.target.closest('.mobile-nav__burger')) return;

			menu.close();
		});

        window.addEventListener('resize', () => {
            if (popNav.classList.contains('active')) positionCatalogMenu();
        });

		document.addEventListener('itsoft:catalog-layout-change', () => {
			if (popNav.classList.contains('active')) positionCatalogMenu();
		});
    }

	document.querySelectorAll('.products-block__carousel').forEach((carousel) => {
		const viewport = carousel.querySelector('.products-block__viewport');
		const previous = carousel.querySelector('.products-block__arrow--prev');
		const next = carousel.querySelector('.products-block__arrow--next');
		if (!viewport || !previous || !next) return;

		const cardStep = () => {
			const card = viewport.querySelector('.catalog-card');
			return card ? card.getBoundingClientRect().width + 20 : viewport.clientWidth;
		};
		const updateControls = () => {
			const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
			previous.disabled = viewport.scrollLeft <= 1;
			next.disabled = viewport.scrollLeft >= maxScroll - 1;
		};

		previous.addEventListener('click', () => viewport.scrollBy({ left: -cardStep(), behavior: 'smooth' }));
		next.addEventListener('click', () => viewport.scrollBy({ left: cardStep(), behavior: 'smooth' }));
		viewport.addEventListener('scroll', updateControls, { passive: true });
		window.addEventListener('resize', updateControls);
		updateControls();
	});

});
