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

	document.addEventListener('DOMContentLoaded', normalizeCheckoutLayout);
	$(document.body).on('updated_checkout', normalizeCheckoutLayout);

	$(document.body).on('checkout_error', function () {
		const noticeGroup = document.querySelector('.woocommerce-NoticeGroup-checkout');
		const notice = noticeGroup?.querySelector('.woocommerce-error, [role="alert"]') || document.querySelector('.woocommerce-error');
		if (!notice || !/совпад/i.test(notice.textContent || '')) return;

		noticeGroup?.classList.add('paper-checkout__error-notice');

		const confirm = document.querySelector('[name="billing_email_confirm"]');
		const row = confirm?.closest('.form-row');
		if (confirm && row) {
			confirm.setAttribute('aria-invalid', 'true');
			row.classList.add('woocommerce-invalid', 'woocommerce-invalid-required-field');
			if (!row.querySelector('.paper-checkout__field-error')) {
				const inlineError = document.createElement('span');
				inlineError.className = 'paper-checkout__field-error';
				inlineError.textContent = 'Адреса электронной почты не совпадают';
				row.appendChild(inlineError);
			}
		}

		const errorContent = '<strong>Проверьте данные</strong><span>Исправьте выделенное поле и продолжите.</span>';
		notice.innerHTML = notice.matches('ul, ol') ? `<li>${errorContent}</li>` : errorContent;
	});

	document.addEventListener('click', function (event) {
		const noteToggle = event.target.closest('[data-checkout-note-toggle]');
		if (noteToggle) {
			const note = document.querySelector('[data-checkout-note]');
			if (note) note.hidden = !noteToggle.checked;
			return;
		}

		const couponToggle = event.target.closest('[data-checkout-coupon-toggle]');
		if (couponToggle) {
			const form = couponToggle.parentElement.querySelector('[data-checkout-coupon]');
			if (form) {
				form.hidden = !form.hidden;
				couponToggle.setAttribute('aria-expanded', String(!form.hidden));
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
		}).always(function () {
			couponApply.disabled = false;
			$(document.body).trigger('update_checkout', { update_shipping_method: false });
		});
	});
})(jQuery);
