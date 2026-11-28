( () => {
	'use strict';

	function initStickyPurchase() {
		const page = document.querySelector( '.product-page' );
		const sticky = page?.querySelector( '[data-product-sticky]' );
		const mainButton = page?.querySelector( '[data-cart-action="add"]' );
		const mainPrice = page?.querySelector( '[data-price-field="current"]' );
		const stickyButton = sticky?.querySelector( '[data-product-sticky-action]' );
		const stickyPrice = sticky?.querySelector( '[data-sticky-price]' );

		if ( ! sticky || ! mainButton || ! stickyButton || ! stickyPrice ) {
			return;
		}

		const mobileQuery = window.matchMedia( '(max-width: 767px)' );
		let purchasePassed = false;

		const sync = () => {
			stickyPrice.textContent = mainPrice?.textContent.trim() || '';
			stickyButton.disabled = mainButton.disabled;
			stickyButton.textContent = mainButton.disabled
				? mainButton.textContent.trim() || 'Недоступно'
				: mainButton.classList.contains( 'cart__btn_in-cart' )
					? 'Перейти в корзину'
					: 'В корзину';
			sticky.hidden = ! mobileQuery.matches || ! purchasePassed;
		};

		stickyButton.addEventListener( 'click', () => {
			if ( mainButton.disabled ) {
				return;
			}

			if ( mainButton.classList.contains( 'cart__btn_in-cart' ) ) {
				mainButton.click();
				return;
			}

			mainButton.scrollIntoView( { block: 'center', behavior: 'smooth' } );
			window.setTimeout( () => mainButton.click(), 280 );
		} );

		new MutationObserver( sync ).observe( mainButton, {
			attributes: true,
			childList: true,
			subtree: true,
			characterData: true,
		} );

		if ( mainPrice ) {
			new MutationObserver( sync ).observe( mainPrice, { childList: true, subtree: true, characterData: true } );
		}

		const updatePosition = () => {
			purchasePassed = mainButton.getBoundingClientRect().bottom < 0;
			sync();
		};

		new IntersectionObserver( updatePosition, { threshold: [ 0, .1, 1 ] } ).observe( mainButton );
		window.addEventListener( 'scroll', updatePosition, { passive: true } );
		window.addEventListener( 'resize', updatePosition );

		mobileQuery.addEventListener?.( 'change', sync );
		updatePosition();
	}

	function initQuickBuy() {
		const page = document.querySelector( '.product-page' );
		const quickBuyButton = page?.querySelector( '[data-product-quick-buy]' );
		const addButton = page?.querySelector( '[data-cart-action="add"]' );

		if ( ! quickBuyButton || ! addButton ) {
			return;
		}

		const cartUrl = quickBuyButton.dataset.cartUrl;
		let waitingForCart = false;
		const sync = () => {
			const state = addButton.dataset.cartState;
			if ( waitingForCart && state === 'in-cart' ) {
				waitingForCart = false;
				window.location.assign( cartUrl );
				return;
			}
			if ( waitingForCart && state === 'error' ) {
				waitingForCart = false;
			}
			quickBuyButton.disabled = waitingForCart || addButton.disabled;
			quickBuyButton.classList.toggle( 'is-loading', waitingForCart );
		};

		quickBuyButton.addEventListener( 'click', () => {
			if ( quickBuyButton.disabled || addButton.disabled ) {
				return;
			}

			if ( addButton.classList.contains( 'cart__btn_in-cart' ) ) {
				window.location.assign( cartUrl );
				return;
			}

			waitingForCart = true;
			addButton.click();
			if ( addButton.dataset.cartState !== 'loading' && addButton.dataset.cartState !== 'in-cart' ) {
				waitingForCart = false;
			}
			sync();
		} );

		new MutationObserver( sync ).observe( addButton, { attributeFilter: [ 'disabled', 'data-cart-state' ] } );
		sync();
	}

	function initStockNotification() {
		const form = document.querySelector( '.product-stock-notify__form[data-stock-nonce-url]' );
		if ( ! form || ! window.fetch ) {
			return;
		}

		const button = form.querySelector( 'button[type="submit"]' );
		const nonce = form.elements.namedItem( 'itsoft_stock_nonce' );
		let submitting = false;
		form.addEventListener( 'submit', async ( event ) => {
			event.preventDefault();
			if ( submitting ) {
				return;
			}
			submitting = true;
			button.disabled = true;
			const controller = new AbortController();
			const timeout = window.setTimeout( () => controller.abort(), 5000 );
			try {
				const response = await fetch( form.dataset.stockNonceUrl, {
					method: 'POST',
					credentials: 'same-origin',
					cache: 'no-store',
					signal: controller.signal,
					body: new URLSearchParams( {
						action: 'itsoft_stock_nonce',
						product_id: form.dataset.stockProduct,
					} ),
				} );
				const result = response.ok ? await response.json() : null;
				if ( result?.success && result.data?.nonce ) {
					nonce.value = result.data.nonce;
				}
			} catch ( error ) {
				// A fresh page already has a valid nonce if the refresh cannot complete.
			} finally {
				window.clearTimeout( timeout );
				form.submit();
			}
		} );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', () => {
			initStickyPurchase();
			initQuickBuy();
			initStockNotification();
		}, { once: true } );
	} else {
		initStickyPurchase();
		initQuickBuy();
		initStockNotification();
	}
} )();
