<?php
/**
 * Customer order history.
 *
 * @package itsoft
 * @version 9.5.0
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_account_orders', $has_orders );

$format_item_count = static function ( int $count ): string {
	$last_two = $count % 100;
	$last     = $count % 10;
	$word     = 1 === $last && 11 !== $last_two ? 'товар' : ( in_array( $last, array( 2, 3, 4 ), true ) && ! in_array( $last_two, array( 12, 13, 14 ), true ) ? 'товара' : 'товаров' );
	return sprintf( '%d %s', $count, $word );
};

$format_purchase_name = static function ( WC_Order $order ): string {
	$items = $order->get_items();
	if ( ! $items ) {
		return __( 'Покупка', 'itsoft' );
	}
	$name = reset( $items )->get_name();
	return count( $items ) > 1 ? sprintf( __( '%1$s + ещё %2$d', 'itsoft' ), $name, count( $items ) - 1 ) : $name;
};
?>

<?php if ( $has_orders ) : ?>
	<section class="account-orders-panel" aria-labelledby="account-orders-title">
		<h2 id="account-orders-title">История покупок</h2>

		<div class="account-orders-table" role="table" aria-labelledby="account-orders-title">
			<div class="account-orders-table__row account-orders-table__row--head screen-reader-text" role="row">
				<span role="columnheader">Покупка</span>
				<span role="columnheader">Статус</span>
				<span role="columnheader">Действие</span>
			</div>

			<?php foreach ( $customer_orders->orders as $customer_order ) : ?>
				<?php
				$order   = wc_get_order( $customer_order );
				$date    = $order ? $order->get_date_created() : null;
				$actions = $order ? wc_get_account_orders_actions( $order ) : array();
				if ( ! $order ) {
					continue;
				}
				?>
				<div class="account-orders-table__row" role="row">
					<div class="account-orders-table__purchase" role="cell">
						<a class="account-orders-table__number" href="<?php echo esc_url( $order->get_view_order_url() ); ?>">Заказ № <?php echo esc_html( $order->get_order_number() ); ?></a>
						<strong><?php echo esc_html( $format_purchase_name( $order ) ); ?></strong>
						<span class="account-orders-table__meta"><?php echo esc_html( $date ? wc_format_datetime( $date, 'j F Y' ) : '' ); ?> · <?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></span>
					</div>
					<span role="cell"><span class="account-order-status account-order-status--<?php echo esc_attr( sanitize_html_class( $order->get_status() ) ); ?>"><?php echo esc_html( wc_get_order_status_name( $order->get_status() ) ); ?></span></span>
					<span class="account-orders-table__actions" role="cell">
						<?php foreach ( $actions as $key => $action ) : ?>
							<?php $labels = array( 'view' => 'Открыть покупку', 'pay' => 'Оплатить →', 'cancel' => 'Отменить' ); ?>
							<a class="account-orders-table__action account-orders-table__action--<?php echo esc_attr( sanitize_html_class( $key ) ); ?>" href="<?php echo esc_url( $action['url'] ); ?>" aria-label="<?php echo esc_attr( $action['aria-label'] ?? $action['name'] ); ?>"><?php echo esc_html( $labels[ $key ] ?? $action['name'] ); ?></a>
						<?php endforeach; ?>
					</span>
				</div>
			<?php endforeach; ?>
		</div>

		<div class="account-orders-mobile">
			<?php foreach ( $customer_orders->orders as $customer_order ) : ?>
				<?php
				$order      = wc_get_order( $customer_order );
				$date       = $order ? $order->get_date_created() : null;
				$item_count = $order ? max( 0, $order->get_item_count() - $order->get_item_count_refunded() ) : 0;
				$actions    = $order ? wc_get_account_orders_actions( $order ) : array();
				if ( ! $order ) {
					continue;
				}
				?>
				<article class="account-order-mobile-card">
					<header class="account-order-mobile-card__purchase">
						<a class="account-orders-table__number" href="<?php echo esc_url( $order->get_view_order_url() ); ?>">Заказ № <?php echo esc_html( $order->get_order_number() ); ?></a>
						<strong><?php echo esc_html( $format_purchase_name( $order ) ); ?></strong>
					</header>
					<span class="account-order-status account-order-status--<?php echo esc_attr( sanitize_html_class( $order->get_status() ) ); ?>"><?php echo esc_html( wc_get_order_status_name( $order->get_status() ) ); ?></span>
					<p class="account-orders-table__meta"><?php echo esc_html( $date ? wc_format_datetime( $date, 'j F Y' ) : '' ); ?> · <?php echo esc_html( $format_item_count( $item_count ) ); ?> · <?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></p>
					<footer>
						<div class="account-order-mobile-card__actions">
							<?php foreach ( $actions as $key => $action ) : ?>
								<?php $labels = array( 'view' => 'Открыть покупку', 'pay' => 'Оплатить →', 'cancel' => 'Отменить' ); ?>
								<a class="account-order-mobile-card__action account-order-mobile-card__action--<?php echo esc_attr( sanitize_html_class( $key ) ); ?>" href="<?php echo esc_url( $action['url'] ); ?>" aria-label="<?php echo esc_attr( $action['aria-label'] ?? $action['name'] ); ?>"><?php echo esc_html( $labels[ $key ] ?? $action['name'] ); ?></a>
							<?php endforeach; ?>
						</div>
					</footer>
				</article>
			<?php endforeach; ?>
		</div>
	</section>

	<?php do_action( 'woocommerce_before_account_orders_pagination' ); ?>
	<?php if ( 1 < $customer_orders->max_num_pages ) : ?>
		<nav class="woocommerce-pagination account-pagination" aria-label="Страницы заказов">
			<?php if ( 1 !== $current_page ) : ?><a class="button" href="<?php echo esc_url( wc_get_endpoint_url( 'orders', $current_page - 1 ) ); ?>">← Назад</a><?php endif; ?>
			<span>Страница <?php echo esc_html( $current_page ); ?> из <?php echo esc_html( $customer_orders->max_num_pages ); ?></span>
			<?php if ( (int) $customer_orders->max_num_pages !== $current_page ) : ?><a class="button" href="<?php echo esc_url( wc_get_endpoint_url( 'orders', $current_page + 1 ) ); ?>">Далее →</a><?php endif; ?>
		</nav>
	<?php endif; ?>
<?php else : ?>
	<div class="account-data-empty account-data-empty--orders">
		<span class="account-data-empty__icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/></svg></span>
		<h2>Покупок пока нет</h2>
		<p>История появится после первой покупки.</p>
		<a class="button" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>">В каталог →</a>
	</div>
<?php endif; ?>

<?php do_action( 'woocommerce_after_account_orders', $has_orders ); ?>
