/* global jQuery */
( () => {
	'use strict';
	let isRefreshing = false;

	const syncCartPageState = () => {
		const page = document.querySelector( '.cart-page' );

		if ( ! page ) {
			return;
		}

		const isEmpty = Boolean( page.querySelector( '.cart-empty-state' ) );
		const lead = page.querySelector( '.cart-page__lead' );
		const hero = page.querySelector( '.cart-page__hero' );

		page.classList.toggle( 'cart-page--empty', isEmpty );

		if ( hero ) {
			hero.hidden = isEmpty;
		}

		if ( lead ) {
			const nextLead = isEmpty ? page.dataset.emptyLead : page.dataset.filledLead;

			if ( nextLead ) {
				lead.textContent = nextLead;
			}
		}
	};

	const refreshCartPage = ( event ) => {
		const page = document.querySelector( '[data-cart-page-url]' );
		const count = event.detail;
		if ( ! page || ! Number.isInteger( count ) || count < 0 ) return;

		const hasCart = Boolean( page.querySelector( '.woocommerce-cart-form .cart_item' ) );
		const currentUrl = new URL( window.location.href );
		const refreshParam = 'itsoft-cart-refresh';
		if ( hasCart === ( count > 0 ) ) {
			if ( currentUrl.searchParams.has( refreshParam ) ) {
				currentUrl.searchParams.delete( refreshParam );
				window.history.replaceState( window.history.state, '', currentUrl );
			}
			return;
		}

		if ( isRefreshing || currentUrl.searchParams.has( refreshParam ) ) return;
		const cartUrl = new URL( page.dataset.cartPageUrl, currentUrl );
		cartUrl.searchParams.set( refreshParam, '1' );
		isRefreshing = true;
		window.location.replace( cartUrl );
	};

	const onReady = () => {
		syncCartPageState();
		document.addEventListener( 'itsoft/cart-session', refreshCartPage );
		window.addEventListener( 'pageshow', ( event ) => {
			if ( event.persisted ) window.location.reload();
		} );

		if ( window.jQuery && document.body ) {
			jQuery( document.body )
				.on( 'wc_cart_emptied updated_wc_div', () => {
					window.requestAnimationFrame( () => syncCartPageState() );
				} );
		}

		const cartContent = document.querySelector( '.cart-page__woocommerce' );
		let quantityUpdateTimer = 0;

		cartContent?.addEventListener( 'change', ( event ) => {
			if ( ! event.target.matches( '.qty' ) ) return;

			const quantity = event.target;
			window.clearTimeout( quantityUpdateTimer );
			quantityUpdateTimer = window.setTimeout( () => {
				const updateButton = quantity.closest( '.woocommerce-cart-form' )?.querySelector( 'button[name="update_cart"]' );
				if ( ! quantity.isConnected ) return;
				if ( ! updateButton ) return;
				updateButton.disabled = false;
				updateButton.click();
			}, 350 );
		} );

		cartContent?.addEventListener( 'click', ( event ) => {
			if ( event.target.closest( '.paper-cart__remove .remove' ) ) {
				// Blurring the quantity field can queue an update just before removal.
				window.clearTimeout( quantityUpdateTimer );
			}
		} );

		if ( cartContent && 'MutationObserver' in window ) {
			new MutationObserver( syncCartPageState ).observe( cartContent, {
				childList: true,
				subtree: true,
			} );
		}
	};

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', onReady );
	} else {
		onReady();
	}
} )();
