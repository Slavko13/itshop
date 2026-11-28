<?php
/**
 * Single customer order.
 *
 * @package itsoft
 * @version 10.6.0
 */

defined( 'ABSPATH' ) || exit;

$notes = $order->get_customer_order_notes();
$date  = $order->get_date_created();
?>

<div class="account-order-detail">
	<section class="account-order-detail__card" aria-labelledby="account-order-detail-title">
		<header class="account-order-detail__head">
			<h2 id="account-order-detail-title">Заказ № <?php echo esc_html( $order->get_order_number() ); ?></h2>
			<span class="account-order-status account-order-status--<?php echo esc_attr( sanitize_html_class( $order->get_status() ) ); ?>"><?php echo esc_html( wc_get_order_status_name( $order->get_status() ) ); ?></span>
		</header>
		<p class="account-order-detail__meta"><?php echo esc_html( $date ? wc_format_datetime( $date, 'j F Y' ) : '' ); ?> · Электронная доставка</p>

		<div class="account-order-detail__items">
			<?php foreach ( $order->get_items( apply_filters( 'woocommerce_purchase_order_item_types', 'line_item' ) ) as $item_id => $item ) : ?>
				<?php
				$product  = $item->get_product();
				$quantity = max( 0, (int) $item->get_quantity() - (int) $order->get_qty_refunded_for_item( $item_id ) );
				?>
				<div class="account-order-detail__item">
					<div class="account-order-detail__image">
						<?php if ( $product ) : ?><?php echo wp_kses_post( $product->get_image( 'woocommerce_thumbnail', array( 'loading' => 'lazy' ) ) ); ?><?php endif; ?>
					</div>
					<div>
						<strong><?php echo esc_html( $item->get_name() ); ?></strong>
						<span><?php echo esc_html( $quantity ); ?> <?php echo 1 === $quantity ? 'лицензия' : ( in_array( $quantity % 10, array( 2, 3, 4 ), true ) && ! in_array( $quantity % 100, array( 12, 13, 14 ), true ) ? 'лицензии' : 'лицензий' ); ?></span>
						<?php do_action( 'woocommerce_order_item_meta_start', $item_id, $item, $order, false ); ?>
						<?php wc_display_item_meta( $item ); ?>
						<?php do_action( 'woocommerce_order_item_meta_end', $item_id, $item, $order, false ); ?>
					</div>
				</div>
			<?php endforeach; ?>
		</div>

		<footer class="account-order-detail__total">
			<span>Итого</span>
			<strong><?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></strong>
		</footer>
	</section>

	<section class="account-order-detail__delivery" aria-labelledby="account-order-delivery-title">
		<h2 id="account-order-delivery-title">Получение ключа</h2>
		<p>Ключ доступен в разделе «Лицензионные ключи». Копия отправлена на e-mail из заказа.</p>
		<a class="button" href="<?php echo esc_url( wc_get_account_endpoint_url( 'licenses' ) ); ?>">Лицензионные ключи →</a>
	</section>

	<?php if ( $notes ) : ?>
		<section class="account-order-detail__updates" aria-labelledby="account-order-updates-title">
			<h2 id="account-order-updates-title">Обновления заказа</h2>
			<ol>
				<?php foreach ( $notes as $note ) : ?>
					<li><time><?php echo esc_html( date_i18n( 'd.m.Y H:i', strtotime( $note->comment_date ) ) ); ?></time><?php echo wp_kses_post( wpautop( wptexturize( $note->comment_content ) ) ); ?></li>
				<?php endforeach; ?>
			</ol>
		</section>
	<?php endif; ?>

	<a class="account-order-detail__back" href="<?php echo esc_url( wc_get_account_endpoint_url( 'orders' ) ); ?>">← Все мои покупки</a>
</div>

<?php
/*
 * Keep the public WooCommerce extension point while replacing only its stock
 * table callback. Third-party callbacks still run at their original priority.
 */
$default_details_priority = has_action( 'woocommerce_view_order', 'woocommerce_order_details_table' );
if ( false !== $default_details_priority ) {
	remove_action( 'woocommerce_view_order', 'woocommerce_order_details_table', (int) $default_details_priority );
}
do_action( 'woocommerce_view_order', $order_id );
if ( false !== $default_details_priority ) {
	add_action( 'woocommerce_view_order', 'woocommerce_order_details_table', (int) $default_details_priority );
}
