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
?>

<?php if ( $has_orders ) : ?>
	<section class="account-orders-panel" aria-labelledby="account-orders-title">
		<h2 id="account-orders-title">История заказов</h2>

		<div class="account-orders-table" role="table" aria-label="История заказов">
			<div class="account-orders-table__row account-orders-table__row--head" role="row">
				<span role="columnheader">Заказ</span>
				<span role="columnheader">Дата</span>
				<span role="columnheader">Статус</span>
				<span role="columnheader">Сумма</span>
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
					<span role="cell"><a class="account-orders-table__number" href="<?php echo esc_url( $order->get_view_order_url() ); ?>">№ <?php echo esc_html( $order->get_order_number() ); ?></a></span>
					<span role="cell"><?php echo esc_html( $date ? wc_format_datetime( $date, 'j F Y' ) : '' ); ?></span>
					<span role="cell"><span class="account-order-status account-order-status--<?php echo esc_attr( sanitize_html_class( $order->get_status() ) ); ?>"><?php echo esc_html( wc_get_order_status_name( $order->get_status() ) ); ?></span></span>
					<span class="account-orders-table__total" role="cell"><?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></span>
					<span class="account-orders-table__actions" role="cell">
						<?php foreach ( $actions as $key => $action ) : ?>
							<?php $labels = array( 'view' => 'Подробнее →', 'pay' => 'Оплатить →', 'cancel' => 'Отменить' ); ?>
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
					<header>
						<a href="<?php echo esc_url( $order->get_view_order_url() ); ?>">№ <?php echo esc_html( $order->get_order_number() ); ?></a>
						<span class="account-order-status account-order-status--<?php echo esc_attr( sanitize_html_class( $order->get_status() ) ); ?>"><?php echo esc_html( wc_get_order_status_name( $order->get_status() ) ); ?></span>
					</header>
					<p><?php echo esc_html( $date ? wc_format_datetime( $date, 'j F Y' ) : '' ); ?> · <?php echo esc_html( $format_item_count( $item_count ) ); ?></p>
					<footer>
						<strong><?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></strong>
						<div class="account-order-mobile-card__actions">
							<?php foreach ( $actions as $key => $action ) : ?>
								<?php $labels = array( 'view' => 'Подробнее →', 'pay' => 'Оплатить →', 'cancel' => 'Отменить' ); ?>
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
		<span class="account-data-empty__icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m4.5 7.8 7.5 4.3 7.5-4.3M12 12v8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
		<h2>Заказов пока нет</h2>
		<p>История появится после первой покупки.</p>
		<a class="button" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>">В каталог →</a>
	</div>
<?php endif; ?>

<?php do_action( 'woocommerce_after_account_orders', $has_orders ); ?>
