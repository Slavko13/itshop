<?php
/**
 * Paper cart, preserving WooCommerce's cart form/actions lifecycle.
 *
 * @package itsoft
 * @version 10.1.0
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_cart' );
?>
<form class="woocommerce-cart-form paper-cart" action="<?php echo esc_url( wc_get_cart_url() ); ?>" method="post">
	<?php do_action( 'woocommerce_before_cart_table' ); ?>

	<div class="paper-cart__table woocommerce-cart-form__contents">
		<div class="paper-cart__head" aria-hidden="true">
			<span><?php esc_html_e( 'Товар', 'itsoft' ); ?></span>
			<span><?php esc_html_e( 'Цена', 'itsoft' ); ?></span>
			<span><?php esc_html_e( 'Количество', 'itsoft' ); ?></span>
			<span><?php esc_html_e( 'Сумма', 'itsoft' ); ?></span>
		</div>

		<?php do_action( 'woocommerce_before_cart_contents' ); ?>
		<?php foreach ( WC()->cart->get_cart() as $cart_item_key => $cart_item ) : ?>
			<?php
			$product      = apply_filters( 'woocommerce_cart_item_product', $cart_item['data'], $cart_item, $cart_item_key );
			$product_id   = apply_filters( 'woocommerce_cart_item_product_id', $cart_item['product_id'], $cart_item, $cart_item_key );
			$product_name = apply_filters( 'woocommerce_cart_item_name', $product ? $product->get_name() : '', $cart_item, $cart_item_key );
			if ( ! $product || ! $product->exists() || $cart_item['quantity'] <= 0 || ! apply_filters( 'woocommerce_cart_item_visible', true, $cart_item, $cart_item_key ) ) {
				continue;
			}
			$product_permalink = apply_filters( 'woocommerce_cart_item_permalink', $product->is_visible() ? $product->get_permalink( $cart_item ) : '', $cart_item, $cart_item_key );
			$thumbnail         = apply_filters( 'woocommerce_cart_item_thumbnail', $product->get_image( 'woocommerce_thumbnail' ), $cart_item, $cart_item_key );
			?>
			<div class="paper-cart__item cart_item <?php echo esc_attr( apply_filters( 'woocommerce_cart_item_class', '', $cart_item, $cart_item_key ) ); ?>">
				<div class="paper-cart__product">
					<a class="paper-cart__image" href="<?php echo esc_url( $product_permalink ?: '#' ); ?>"><?php echo wp_kses_post( $thumbnail ); ?></a>
					<div class="paper-cart__product-copy">
						<?php if ( $product_permalink ) : ?>
							<a class="paper-cart__name" href="<?php echo esc_url( $product_permalink ); ?>"><?php echo esc_html( $product_name ); ?></a>
						<?php else : ?>
							<strong class="paper-cart__name"><?php echo esc_html( $product_name ); ?></strong>
						<?php endif; ?>
						<span class="paper-cart__meta"><?php echo wp_kses_post( wc_get_formatted_cart_item_data( $cart_item ) ); ?><?php esc_html_e( 'Электронный ключ', 'itsoft' ); ?></span>
					</div>
				</div>

				<div class="paper-cart__cell paper-cart__price" data-title="<?php esc_attr_e( 'Цена', 'itsoft' ); ?>">
					<?php echo wp_kses_post( apply_filters( 'woocommerce_cart_item_price', WC()->cart->get_product_price( $product ), $cart_item, $cart_item_key ) ); ?>
				</div>

				<div class="paper-cart__cell paper-cart__quantity" data-title="<?php esc_attr_e( 'Количество', 'itsoft' ); ?>">
					<?php
					$quantity = woocommerce_quantity_input(
						array(
							'input_name'   => "cart[{$cart_item_key}][qty]",
							'input_value'  => $cart_item['quantity'],
							'max_value'    => $product->is_sold_individually() ? 1 : $product->get_max_purchase_quantity(),
							'min_value'    => $product->is_sold_individually() ? 1 : 0,
							'product_name' => $product_name,
						),
						$product,
						false
					);
					echo apply_filters( 'woocommerce_cart_item_quantity', $quantity, $cart_item_key, $cart_item ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
					?>
				</div>

				<div class="paper-cart__cell paper-cart__subtotal" data-title="<?php esc_attr_e( 'Сумма', 'itsoft' ); ?>">
					<?php echo wp_kses_post( apply_filters( 'woocommerce_cart_item_subtotal', WC()->cart->get_product_subtotal( $product, $cart_item['quantity'] ), $cart_item, $cart_item_key ) ); ?>
				</div>

				<div class="paper-cart__remove">
					<?php
					echo apply_filters( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
						'woocommerce_cart_item_remove_link',
						sprintf(
							'<a role="button" href="%s" class="remove" aria-label="%s" data-product_id="%s" data-product_sku="%s"><svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M6.25 3.25h5.5M3.75 5.25h10.5M5 5.25l.55 9h6.9l.55-9M7.25 7.5v4.5M10.75 7.5v4.5"/></svg></a>',
							esc_url( wc_get_cart_remove_url( $cart_item_key ) ),
							esc_attr( sprintf( __( 'Удалить %s из корзины', 'itsoft' ), wp_strip_all_tags( $product_name ) ) ),
							esc_attr( $product_id ),
							esc_attr( $product->get_sku() )
						),
						$cart_item_key
					);
					?>
				</div>
			</div>
		<?php endforeach; ?>
		<?php do_action( 'woocommerce_cart_contents' ); ?>

		<div class="paper-cart__actions actions">
			<?php if ( wc_coupons_enabled() ) : ?>
				<div class="coupon">
					<label for="coupon_code" class="paper-cart__coupon-label"><?php esc_html_e( 'Купон', 'itsoft' ); ?></label>
					<input type="text" name="coupon_code" class="input-text" id="coupon_code" value="" placeholder="<?php esc_attr_e( 'Код купона', 'itsoft' ); ?>">
					<button type="submit" class="button" name="apply_coupon" value="<?php esc_attr_e( 'Применить', 'itsoft' ); ?>"><?php esc_html_e( 'Применить', 'itsoft' ); ?></button>
					<?php do_action( 'woocommerce_cart_coupon' ); ?>
				</div>
			<?php endif; ?>

			<button type="submit" class="button" name="update_cart" value="<?php esc_attr_e( 'Обновить корзину', 'itsoft' ); ?>"><?php esc_html_e( 'Обновить корзину', 'itsoft' ); ?></button>
			<?php do_action( 'woocommerce_cart_actions' ); ?>
			<?php wp_nonce_field( 'woocommerce-cart', 'woocommerce-cart-nonce' ); ?>
		</div>
		<?php do_action( 'woocommerce_after_cart_contents' ); ?>
	</div>

	<?php do_action( 'woocommerce_after_cart_table' ); ?>
</form>

<?php do_action( 'woocommerce_before_cart_collaterals' ); ?>
<div class="cart-collaterals">
	<?php do_action( 'woocommerce_cart_collaterals' ); ?>
</div>
<?php do_action( 'woocommerce_after_cart' ); ?>
