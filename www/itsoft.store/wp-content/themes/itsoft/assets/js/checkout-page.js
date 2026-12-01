(function ($) {
	'use strict';

	function normalizeCheckoutLayout() {
		const slot = document.querySelector('[data-place-order-slot]');
		const placeOrder = document.querySelector('#payment .place-order');
		if (!slot || !placeOrder || placeOrder.parentElement === slot) return;

		// Checkout refreshes replace #payment, but a previously moved action remains
		// outside that fragment. Keep exactly one current WooCommerce action block.
		slot.replaceChildren(placeOrder);
	}

	function syncCheckoutDisclosures() {
		const panel = document.querySelector('[data-checkout-disclosures]');
		if (!panel) return;
		const coupon = panel.querySelector('[data-checkout-coupon]');
		const note = panel.querySelector('[data-checkout-note]');
		const expanded = !coupon.hidden || !note.hidden;
		const noteToggle = document.querySelector('[data-checkout-note-toggle]');
		const label = noteToggle?.closest('label');
		const slot = expanded ? panel.querySelector('[data-checkout-optional-expanded]') : document.querySelector('[data-checkout-optional]');
		const shouldMove = label && slot && label.parentElement !== slot;
		const restoreFocus = shouldMove && noteToggle === document.activeElement;
		if (shouldMove) slot.append(label);
		panel.hidden = !expanded;
		if (restoreFocus) noteToggle.focus({ preventScroll: true });
		document.querySelector('[data-checkout-coupon-toggle]')?.setAttribute('aria-expanded', String(!coupon.hidden));
	}

	function refreshCheckout() {
		normalizeCheckoutLayout();
		syncCheckoutDisclosures();
	}

	document.addEventListener('DOMContentLoaded', refreshCheckout);
	$(document.body).on('updated_checkout', refreshCheckout);

	$(document.body).on('checkout_error', function () {
		const checkout = document.querySelector('form.paper-checkout');
		const noticeGroup = checkout?.querySelector('.woocommerce-NoticeGroup-checkout');
		const notice = noticeGroup?.querySelector('.woocommerce-error') || noticeGroup?.querySelector('[role="alert"]');
		const items = notice?.matches('ul, ol') ? [...notice.children] : [notice];
		let firstMissingField;
		for (const item of items) {
			if (!item?.matches('[data-itsoft-required][data-id]')) continue;
			const field = document.getElementById(item.dataset.id);
			const row = field?.closest('.form-row');
			if (!row || !checkout.contains(row)) continue;
			item.hidden = true;
			field.setAttribute('aria-invalid', 'true');
			row.classList.add('woocommerce-invalid', 'woocommerce-invalid-required-field');
			firstMissingField ||= field;
		}
		if (firstMissingField && items.every(item => item.hidden)) {
			noticeGroup.hidden = true;
			$('html, body').stop(true);
			firstMissingField.focus();
			return;
		}
		const mismatch = items.find(item => /совпада/iu.test(item?.textContent || ''));
		if (!mismatch) return;
		const message = mismatch.textContent.trim();
		noticeGroup.classList.add('paper-checkout__error-notice');
		document.querySelector('.paper-checkout__main')?.prepend(noticeGroup);

		const confirm = document.querySelector('[name="billing_email_confirm"]');
		const row = confirm?.closest('.form-row');
		if (confirm && row) {
			confirm.setAttribute('aria-invalid', 'true');
			row.classList.add('woocommerce-invalid', 'woocommerce-invalid-required-field');
			let inlineError = row.querySelector('.paper-checkout__field-error');
			if (!inlineError) {
				inlineError = document.createElement('span');
				inlineError.className = 'paper-checkout__field-error';
				inlineError.id = 'paper-checkout-email-mismatch';
				row.appendChild(inlineError);
			}
			inlineError.textContent = message;
			const descriptions = new Set((confirm.getAttribute('aria-describedby') || '').split(/\s+/u).filter(Boolean));
			descriptions.add(inlineError.id);
			confirm.setAttribute('aria-describedby', [...descriptions].join(' '));
		}

		const title = document.createElement('strong');
		title.textContent = 'Проверьте данные';
		const hint = document.createElement('span');
		hint.textContent = 'Исправьте выделенное поле и продолжите.';
		mismatch.replaceChildren(title, hint);
	});

	document.addEventListener('input', function (event) {
		if (!event.target.matches('[name="billing_email"], [name="billing_email_confirm"]')) return;
		const error = document.getElementById('paper-checkout-email-mismatch');
		const email = document.querySelector('[name="billing_email"]');
		const confirm = document.querySelector('[name="billing_email_confirm"]');
		if (!error || !email?.value || !confirm || email.value.trim().toLowerCase() !== confirm.value.trim().toLowerCase()) return;
		const descriptions = confirm.getAttribute('aria-describedby')?.split(/\s+/u).filter(id => id !== error.id);
		if (descriptions?.length) confirm.setAttribute('aria-describedby', descriptions.join(' '));
		else confirm.removeAttribute('aria-describedby');
		confirm.removeAttribute('aria-invalid');
		error.closest('.form-row')?.classList.remove('woocommerce-invalid', 'woocommerce-invalid-required-field');
		error.remove();
	});

	document.addEventListener('click', function (event) {
		const noteToggle = event.target.closest('[data-checkout-note-toggle]');
		if (noteToggle) {
			const note = document.querySelector('[data-checkout-note]');
			if (note) note.hidden = !noteToggle.checked;
			syncCheckoutDisclosures();
			return;
		}

		const couponToggle = event.target.closest('[data-checkout-coupon-toggle]');
		if (couponToggle) {
			const form = document.getElementById(couponToggle.getAttribute('aria-controls'));
			if (form) {
				form.hidden = !form.hidden;
				syncCheckoutDisclosures();
				if (!form.hidden) form.querySelector('input')?.focus();
			}
			return;
		}

		const couponApply = event.target.closest('[data-checkout-coupon-apply]');
		if (!couponApply || typeof window.wc_checkout_params === 'undefined') return;

		const couponForm = couponApply.closest('[data-checkout-coupon]');
		const input = couponForm?.querySelector('input');
		const couponCode = input?.value.trim();
		if (!couponCode) {
			input?.focus();
			return;
		}

		couponApply.disabled = true;
		$.ajax({
			type: 'POST',
			url: window.wc_checkout_params.wc_ajax_url.replace('%%endpoint%%', 'apply_coupon'),
			data: {
				security: window.wc_checkout_params.apply_coupon_nonce,
				coupon_code: couponCode,
			},
		}).done(function (response) {
			const notices = document.querySelector('.woocommerce-notices-wrapper');
			if (notices && typeof response === 'string') {
				notices.innerHTML = response;
				const alert = notices.querySelector('.woocommerce-error, .woocommerce-message, [role="alert"]');
				if (alert) {
					alert.setAttribute('role', alert.classList.contains('woocommerce-error') ? 'alert' : 'status');
					alert.scrollIntoView({ behavior: 'smooth', block: 'center' });
				}
			}
		}).fail(function () {
			const notices = document.querySelector('.woocommerce-notices-wrapper');
			if (notices) {
				notices.innerHTML = '<ul class="woocommerce-error" role="alert"><li>Не удалось проверить купон. Попробуйте ещё раз.</li></ul>';
			}
		}).always(function () {
			couponApply.disabled = false;
			$(document.body).trigger('update_checkout', { update_shipping_method: false });
		});
	});
})(jQuery);
