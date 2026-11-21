<?php
/**
 * Compact Paper order summary.
 *
 * @package itsoft
 * @version 5.2.0
 */

defined( 'ABSPATH' ) || exit;
?>
<div class="paper-order-summary woocommerce-checkout-review-order-table">
	<div class="paper-order-summary__items">
		<?php
		do_action( 'woocommerce_review_order_before_cart_contents' );
		foreach ( WC()->cart->get_cart() as $cart_item_key => $cart_item ) {
			$product = apply_filters( 'woocommerce_cart_item_product', $cart_item['data'], $cart_item, $cart_item_key );
			if ( ! $product || ! $product->exists() || $cart_item['quantity'] <= 0 || ! apply_filters( 'woocommerce_checkout_cart_item_visible', true, $cart_item, $cart_item_key ) ) {
				continue;
			}
			?>
			<div class="paper-order-summary__item">
				<?php echo wp_kses_post( $product->get_image( 'woocommerce_thumbnail' ) ); ?>
				<div>
					<strong><?php echo esc_html( $product->get_name() ); ?></strong>
					<span><?php echo esc_html( sprintf( _n( '%d лицензия', '%d лицензии', (int) $cart_item['quantity'], 'itsoft' ), (int) $cart_item['quantity'] ) ); ?> · <?php esc_html_e( 'Электронный ключ', 'itsoft' ); ?></span>
				</div>
			</div>
			<?php
		}
		do_action( 'woocommerce_review_order_after_cart_contents' );
		?>
	</div>

	<div class="paper-order-summary__row">
		<span><?php esc_html_e( 'Подытог', 'itsoft' ); ?></span>
		<strong><?php wc_cart_totals_subtotal_html(); ?></strong>
	</div>

	<div class="paper-order-summary__coupon">
		<button type="button" data-checkout-coupon-toggle><?php esc_html_e( 'Есть купон? Добавить код', 'itsoft' ); ?> ↓</button>
		<div data-checkout-coupon hidden>
			<input type="text" name="paper_coupon_code" placeholder="<?php esc_attr_e( 'Введите код', 'itsoft' ); ?>">
			<button type="button" data-checkout-coupon-apply><?php esc_html_e( 'Применить', 'itsoft' ); ?></button>
		</div>
	</div>

	<?php foreach ( WC()->cart->get_coupons() as $code => $coupon ) : ?>
		<div class="paper-order-summary__row paper-order-summary__discount">
			<span><?php wc_cart_totals_coupon_label( $coupon ); ?></span>
			<strong><?php wc_cart_totals_coupon_html( $coupon ); ?></strong>
		</div>
	<?php endforeach; ?>

	<?php do_action( 'woocommerce_review_order_before_shipping' ); ?>
	<?php do_action( 'woocommerce_review_order_after_shipping' ); ?>

	<?php foreach ( WC()->cart->get_fees() as $fee ) : ?>
		<div class="paper-order-summary__row paper-order-summary__fee">
			<span><?php echo esc_html( $fee->name ); ?></span>
			<strong><?php wc_cart_totals_fee_html( $fee ); ?></strong>
		</div>
	<?php endforeach; ?>

	<?php if ( wc_tax_enabled() && ! WC()->cart->display_prices_including_tax() ) : ?>
		<?php foreach ( WC()->cart->get_tax_totals() as $code => $tax ) : ?>
			<div class="paper-order-summary__row paper-order-summary__tax tax-rate tax-rate-<?php echo esc_attr( sanitize_title( $code ) ); ?>">
				<span><?php echo esc_html( $tax->label ); ?></span>
				<strong><?php echo wp_kses_post( $tax->formatted_amount ); ?></strong>
			</div>
		<?php endforeach; ?>
	<?php endif; ?>

	<?php do_action( 'woocommerce_review_order_before_order_total' ); ?>
	<div class="paper-order-summary__row paper-order-summary__total">
		<span><?php esc_html_e( 'Итого', 'itsoft' ); ?></span>
		<strong><?php wc_cart_totals_order_total_html(); ?></strong>
	</div>
	<?php do_action( 'woocommerce_review_order_after_order_total' ); ?>
</div>
