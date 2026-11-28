/* global jQuery, ITSOFT_PRODUCT_CARD_CART */
( () => {
	'use strict';

	const config = window.ITSOFT_PRODUCT_CARD_CART || {};
	const i18n = config.i18n || {};
	const selector = '.catalog-card__buy';
	let picker = null;
	let pickerState = null;
	let lastTrigger = null;

	const getButton = ( target ) => target?.closest?.( selector ) || null;
	const getLabel = ( button ) => button?.querySelector( '.catalog-card__buy-label' ) || null;
	const isInCart = ( button ) => Boolean(
		button
		&& (
			button.dataset.cartState === 'in-cart'
			|| button.classList.contains( 'catalog-card__buy--added' )
			|| button.classList.contains( 'added' )
		)
	);

	const getCartUrl = ( button ) => (
		button?.dataset.cartUrl
		|| config.cartUrl
		|| document.querySelector( '.user-nav__cart' )?.href
		|| '/cart/'
	);

	const parseVariations = ( card ) => {
		try {
			const parsed = JSON.parse( card?.dataset.productVariations || '[]' );
			return Array.isArray( parsed ) ? parsed.filter( ( item ) => Number( item.id ) > 0 ) : [];
		} catch ( error ) {
			return [];
		}
	};

	const escapeHtml = ( value ) => String( value || '' )
		.replaceAll( '&', '&amp;' )
		.replaceAll( '<', '&lt;' )
		.replaceAll( '>', '&gt;' )
		.replaceAll( '"', '&quot;' );

	const closeIcon = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
	const selectionAction = ( action ) => action === 'quick' ? ( i18n.goToCart || 'Перейти в корзину' ) : ( i18n.addSelection || 'Добавить в корзину' );

	const showAddedNotice = ( card, variation = null ) => {
		if ( ! card ) return;
		let notice = document.querySelector( '.catalog-cart-notice' );
		if ( ! notice ) {
			notice = document.createElement( 'section' );
			notice.className = 'catalog-cart-notice';
			notice.setAttribute( 'role', 'status' );
			notice.setAttribute( 'aria-live', 'polite' );
			document.body.appendChild( notice );
		}

		const productName = card.dataset.productTitle || '';
		const variationLabel = variation?.label || '';
		const price = variation?.price || card.querySelector( '.catalog-card__price-current, .catalog-card__price-current--regular' )?.textContent?.trim() || '';
		const cartUrl = getCartUrl( card.querySelector( selector ) );
		notice.innerHTML = `
			<header class="catalog-cart-notice__header">
				<span class="catalog-cart-notice__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="m4 11 4.5 4.5L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
				<strong class="catalog-cart-notice__title">${ escapeHtml( i18n.addedNotice || 'Добавлено в корзину' ) }</strong>
				<button class="catalog-cart-notice__close" type="button" aria-label="${ escapeHtml( i18n.close || 'Закрыть уведомление' ) }">${ closeIcon }</button>
			</header>
			<div class="catalog-cart-notice__item">
				<span class="catalog-cart-notice__product">${ escapeHtml( productName ) }</span>
				<span class="catalog-cart-notice__summary">${ variationLabel ? `${ escapeHtml( variationLabel ) } · ` : '' }<span aria-hidden="true">1 шт.</span><span class="screen-reader-text">${ escapeHtml( i18n.quantity || 'Количество' ) }: 1</span>${ price ? ` · ${ escapeHtml( price ) }` : '' }</span>
			</div>
			<a class="catalog-cart-notice__link" href="${ escapeHtml( cartUrl ) }">${ escapeHtml( i18n.goToCart || 'Перейти в корзину' ) }</a>`;
		notice.hidden = false;
		notice.querySelector( '.catalog-cart-notice__close' )?.addEventListener( 'click', () => {
			notice.hidden = true;
		} );
	};

	const ensurePicker = () => {
		if ( picker ) return picker;

		picker = document.createElement( 'div' );
		picker.className = 'variation-picker';
		picker.hidden = true;
		picker.innerHTML = `
			<div class="variation-picker__backdrop" data-variation-close></div>
			<section class="variation-picker__dialog" role="dialog" aria-modal="true" aria-labelledby="variation-picker-title" tabindex="-1">
				<header class="variation-picker__header">
					<h2 id="variation-picker-title">${ escapeHtml( i18n.selectTitle || 'Выберите тип ключа' ) }</h2>
					<button class="variation-picker__close" type="button" data-variation-close aria-label="${ escapeHtml( i18n.close || 'Закрыть окно выбора' ) }">${ closeIcon }</button>
				</header>
				<div class="variation-picker__product">
					<img class="variation-picker__image" alt="" />
					<strong class="variation-picker__name"></strong>
				</div>
				<div class="variation-picker__selection">
					<div class="variation-picker__label" id="variation-picker-label"></div>
					<div class="variation-picker__options" role="radiogroup" aria-labelledby="variation-picker-label"></div>
				</div>
				<div class="variation-picker__confirmation">
					<div class="variation-picker__total" hidden><span>${ escapeHtml( i18n.total || 'Итого' ) }</span><strong></strong></div>
					<div class="variation-picker__error" role="alert" hidden></div>
					<button class="variation-picker__submit" type="button" disabled></button>
				</div>
			</section>`;
		document.body.appendChild( picker );

		picker.addEventListener( 'click', ( event ) => {
			if ( event.target.closest( '[data-variation-close]' ) ) {
				closePicker();
				return;
			}

			const option = event.target.closest( '[data-variation-id]' );
			if ( option ) selectVariation( Number( option.dataset.variationId ) );
		} );

		picker.querySelector( '.variation-picker__submit' ).addEventListener( 'click', submitVariation );
		return picker;
	};

	const openPicker = ( trigger, card, action ) => {
		const variations = parseVariations( card );
		if ( ! variations.length ) return;

		const modal = ensurePicker();
		lastTrigger = trigger;
		pickerState = { card, action, variations, selectedId: 0, submitting: false };
		modal.querySelector( '#variation-picker-title' ).textContent = action === 'quick' ? ( i18n.quickBuy || 'Купить в 1 клик' ) : ( i18n.selectTitle || 'Выберите тип ключа' );
		modal.querySelector( '.variation-picker__image' ).src = card.dataset.productImage || '';
		modal.querySelector( '.variation-picker__name' ).textContent = card.dataset.productTitle || '';
		modal.querySelector( '.variation-picker__label' ).textContent = card.dataset.variationLabel || 'Тип ключа';
		modal.querySelector( '.variation-picker__options' ).innerHTML = variations.map( ( item ) => `
			<button class="variation-picker__option" type="button" role="radio" aria-checked="false" data-variation-id="${ Number( item.id ) }">
				<span class="variation-picker__radio" aria-hidden="true"></span>
				<span class="variation-picker__option-label">${ escapeHtml( item.label ) }</span>
				<strong>${ escapeHtml( item.price ) }</strong>
			</button>` ).join( '' );
		modal.querySelector( '.variation-picker__total' ).hidden = true;
		modal.querySelector( '.variation-picker__error' ).hidden = true;
		const submit = modal.querySelector( '.variation-picker__submit' );
		submit.disabled = true;
		submit.textContent = selectionAction( action );
		modal.hidden = false;
		document.documentElement.classList.add( 'variation-picker-open' );
		modal.querySelector( '.variation-picker__dialog' ).focus();
	};

	const closePicker = () => {
		if ( ! picker || picker.hidden || pickerState?.submitting ) return;
		picker.hidden = true;
		pickerState = null;
		document.documentElement.classList.remove( 'variation-picker-open' );
		lastTrigger?.focus?.();
		lastTrigger = null;
	};

	const selectVariation = ( variationId ) => {
		if ( ! pickerState || ! picker ) return;
		const selected = pickerState.variations.find( ( item ) => Number( item.id ) === variationId );
		if ( ! selected ) return;
		pickerState.selectedId = variationId;
		picker.querySelectorAll( '[data-variation-id]' ).forEach( ( node ) => {
			const active = Number( node.dataset.variationId ) === variationId;
			node.classList.toggle( 'is-selected', active );
			node.setAttribute( 'aria-checked', active ? 'true' : 'false' );
		} );
		const total = picker.querySelector( '.variation-picker__total' );
		total.hidden = false;
		total.querySelector( 'strong' ).textContent = selected.price || '';
		picker.querySelector( '.variation-picker__submit' ).disabled = false;
	};

	const submitVariation = async () => {
		if ( ! pickerState || ! pickerState.selectedId || pickerState.submitting ) return;
		const submit = picker.querySelector( '.variation-picker__submit' );
		const error = picker.querySelector( '.variation-picker__error' );
		pickerState.submitting = true;
		submit.disabled = true;
		submit.textContent = i18n.adding || 'Добавляем…';
		error.hidden = true;

		try {
			const selectedVariation = pickerState.variations.find( ( item ) => Number( item.id ) === pickerState.selectedId ) || null;
			const body = new URLSearchParams( {
				action: 'itsoft_add_to_cart',
				nonce: config.nonce || '',
				product_id: String( pickerState.selectedId ),
				quantity: '1',
			} );
			const response = await fetch( config.ajaxUrl, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: body.toString() } );
			const payload = await response.json();
			if ( ! response.ok || ! payload?.success ) throw new Error( payload?.data?.message || i18n.error );
			const cart = payload?.data?.cart || null;
			document.dispatchEvent( new CustomEvent( 'itsoft/cart-updated', { detail: { cart } } ) );
			if ( pickerState.action === 'quick' ) {
				window.location.assign( config.cartUrl || '/cart/' );
				return;
			}
			const cardButton = pickerState.card.querySelector( selector );
			pickerState.submitting = false;
			markInCart( cardButton );
			showAddedNotice( pickerState.card, selectedVariation );
			closePicker();
		} catch ( requestError ) {
			error.textContent = requestError.message || i18n.error || 'Не удалось добавить товар. Попробуйте ещё раз.';
			error.hidden = false;
		} finally {
			if ( pickerState ) pickerState.submitting = false;
			submit.disabled = ! pickerState?.selectedId;
			if ( pickerState ) submit.textContent = selectionAction( pickerState.action );
		}
	};

	const markInCart = ( button ) => {
		if ( ! button ) return;

		const label = getLabel( button );
		const cartUrl = getCartUrl( button );

		button.classList.remove( 'catalog-card__buy--loading' );
		button.classList.add( 'catalog-card__buy--added', 'added' );
		button.dataset.cartState = 'in-cart';
		button.dataset.cartRequest = 'idle';
		button.dataset.cartUrl = cartUrl;
		button.dataset.cartReadyAt = String( Date.now() + 500 );
		window.clearTimeout( Number( button.dataset.cartTimeout || 0 ) );
		delete button.dataset.cartTimeout;
		button.removeAttribute( 'aria-busy' );
		button.setAttribute( 'href', cartUrl );

		if ( label ) {
			label.textContent = i18n.added || 'В корзине';
		}
	};

	const restoreButton = ( button ) => {
		if ( ! button || isInCart( button ) ) return;

		const label = getLabel( button );
		button.classList.remove( 'catalog-card__buy--loading' );
		button.removeAttribute( 'aria-busy' );
		button.dataset.cartRequest = 'idle';
		window.clearTimeout( Number( button.dataset.cartTimeout || 0 ) );
		delete button.dataset.cartTimeout;
		if ( label && button.dataset.originalLabel ) {
			label.textContent = button.dataset.originalLabel;
		}
	};

	/*
	 * WooCommerce listens for add-to-cart on the bubbling phase. Capture the
	 * click first so a card which is already in the cart always navigates and
	 * can never start another add request.
	 */
	document.addEventListener( 'click', ( event ) => {
		const button = getButton( event.target );
		if ( button && isInCart( button ) ) {
			event.preventDefault();
			event.stopImmediatePropagation();
			if ( Date.now() < Number( button.dataset.cartReadyAt || 0 ) ) return;
			window.location.assign( getCartUrl( button ) );
			return;
		}

		const variationTrigger = event.target.closest?.( '.catalog-card__variation-trigger' );
		if ( variationTrigger ) {
			event.preventDefault();
			event.stopImmediatePropagation();
			openPicker( variationTrigger, variationTrigger.closest( '.catalog-card' ), variationTrigger.dataset.variationAction || 'cart' );
			return;
		}

		if ( ! button ) return;

		if ( button.dataset.cartRequest === 'loading' ) {
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}
	}, true );

	document.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' && picker && ! picker.hidden ) closePicker();
	} );

	document.addEventListener( 'DOMContentLoaded', () => {
		document.querySelectorAll( `${ selector }[data-cart-state="in-cart"], ${ selector }.catalog-card__buy--added, ${ selector }.added` )
			.forEach( markInCart );
	} );

	if ( typeof jQuery === 'undefined' ) return;

	jQuery( document.body ).on( 'adding_to_cart', ( event, button ) => {
		const element = button && button[ 0 ];
		const label = getLabel( element );

		if ( ! element || ! label || isInCart( element ) ) return;

		if ( ! element.dataset.originalLabel ) {
			element.dataset.originalLabel = label.textContent.trim();
		}

		element.classList.add( 'catalog-card__buy--loading' );
		element.setAttribute( 'aria-busy', 'true' );
		element.dataset.cartRequest = 'loading';
		label.textContent = i18n.adding || 'Добавляем…';
		element.dataset.cartTimeout = String( window.setTimeout( () => restoreButton( element ), 15000 ) );
	} );

	jQuery( document.body ).on( 'added_to_cart', ( event, fragments, cartHash, button ) => {
		const element = button && button[ 0 ];
		markInCart( element );
		showAddedNotice( element?.closest?.( '.catalog-card' ) );
	} );

	jQuery( document ).ajaxError( ( event, request, settings ) => {
		if ( ! String( settings?.url || '' ).includes( 'wc-ajax=add_to_cart' ) ) return;
		document.querySelectorAll( `${ selector }[data-cart-request="loading"]` ).forEach( restoreButton );
	} );
} )();
