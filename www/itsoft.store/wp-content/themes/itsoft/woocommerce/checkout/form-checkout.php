<?php
/**
 * Paper checkout form built on WooCommerce's classic checkout lifecycle.
 *
 * @package itsoft
 * @version 9.4.0
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_checkout_form', $checkout );

if ( ! $checkout->is_registration_enabled() && $checkout->is_registration_required() && ! is_user_logged_in() ) {
	echo esc_html( apply_filters( 'woocommerce_checkout_must_be_logged_in_message', __( 'Для оформления заказа необходимо войти.', 'itsoft' ) ) );
	return;
}
?>

<form name="checkout" method="post" class="checkout woocommerce-checkout paper-checkout" action="<?php echo esc_url( wc_get_checkout_url() ); ?>" enctype="multipart/form-data" aria-label="<?php esc_attr_e( 'Оформление заказа', 'itsoft' ); ?>">
	<div class="paper-checkout__layout">
		<div class="paper-checkout__main">
			<?php if ( $checkout->get_checkout_fields() ) : ?>
				<?php do_action( 'woocommerce_checkout_before_customer_details' ); ?>
				<div id="customer_details" class="paper-checkout__customer">
					<?php do_action( 'woocommerce_checkout_billing' ); ?>
				</div>
				<?php do_action( 'woocommerce_checkout_after_customer_details' ); ?>
			<?php endif; ?>

			<section class="paper-checkout__panel paper-checkout__panel--payment" aria-labelledby="paper-payment-title">
				<h2 id="paper-payment-title"><?php esc_html_e( 'Способ оплаты', 'itsoft' ); ?></h2>
				<?php woocommerce_checkout_payment(); ?>
			</section>

			<section class="paper-checkout__panel paper-checkout__optional" data-checkout-optional>
				<label class="paper-checkout__note-toggle" for="paper-order-note-toggle">
					<input id="paper-order-note-toggle" type="checkbox" data-checkout-note-toggle>
					<span><?php esc_html_e( 'Добавить примечание к заказу', 'itsoft' ); ?></span>
				</label>
				<div class="paper-checkout__note" data-checkout-note hidden>
					<label for="order_comments"><?php esc_html_e( 'Примечание', 'itsoft' ); ?></label>
					<textarea name="order_comments" id="order_comments" rows="3" placeholder="<?php esc_attr_e( 'Комментарий к покупке', 'itsoft' ); ?>"><?php echo esc_textarea( $checkout->get_value( 'order_comments' ) ); ?></textarea>
				</div>
			</section>

			<div class="paper-checkout__actions">
				<p class="paper-checkout__terms-copy">
					<?php esc_html_e( 'Оформляя заказ, вы принимаете условия', 'itsoft' ); ?>
					<a href="<?php echo esc_url( home_url( '/offer/' ) ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'оферты', 'itsoft' ); ?></a>
					<?php esc_html_e( 'и', 'itsoft' ); ?>
					<a href="<?php echo esc_url( home_url( '/privacy/' ) ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'политики конфиденциальности', 'itsoft' ); ?></a>.
				</p>
				<div class="paper-checkout__actions-row">
					<a class="paper-checkout__back" href="<?php echo esc_url( wc_get_cart_url() ); ?>">← <?php esc_html_e( 'Вернуться в корзину', 'itsoft' ); ?></a>
					<div class="paper-checkout__place-order" data-place-order-slot></div>
				</div>
			</div>
		</div>

		<aside class="paper-checkout__summary" aria-labelledby="order_review_heading">
			<?php do_action( 'woocommerce_checkout_before_order_review_heading' ); ?>
			<h2 id="order_review_heading"><?php esc_html_e( 'Ваш заказ', 'itsoft' ); ?></h2>
			<?php do_action( 'woocommerce_checkout_before_order_review' ); ?>
			<div id="order_review" class="woocommerce-checkout-review-order">
				<?php woocommerce_order_review(); ?>
				<div class="paper-checkout__extensions">
					<?php
					remove_action( 'woocommerce_checkout_order_review', 'woocommerce_order_review', 10 );
					remove_action( 'woocommerce_checkout_order_review', 'woocommerce_checkout_payment', 20 );
					do_action( 'woocommerce_checkout_order_review' );
					add_action( 'woocommerce_checkout_order_review', 'woocommerce_order_review', 10 );
					add_action( 'woocommerce_checkout_order_review', 'woocommerce_checkout_payment', 20 );
					?>
				</div>
			</div>
			<?php do_action( 'woocommerce_checkout_after_order_review' ); ?>
		</aside>
	</div>
</form>

<?php do_action( 'woocommerce_after_checkout_form', $checkout ); ?>
