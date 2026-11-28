<?php
/**
 * Account overview.
 *
 * @package itsoft
 * @version 4.4.0
 */

defined( 'ABSPATH' ) || exit;

$customer_id  = get_current_user_id();
$order_count  = wc_get_customer_order_count( $customer_id );
$license_count = (int) apply_filters( 'itsoft_account_license_count', 0, $customer_id );
$recent_orders = wc_get_orders(
	array(
		'customer_id' => $customer_id,
		'limit'       => 3,
		'orderby'     => 'date',
		'order'       => 'DESC',
	)
);
?>

<section class="account-dashboard">
	<div class="account-dashboard__grid">
		<section class="account-dashboard-card account-dashboard-card--orders">
			<header class="account-dashboard-card__header">
				<div><h3>Последние покупки</h3></div>
				<?php if ( $recent_orders ) : ?><a href="<?php echo esc_url( wc_get_account_endpoint_url( 'orders' ) ); ?>">Все покупки</a><?php endif; ?>
			</header>

			<?php if ( $recent_orders ) : ?>
				<div class="account-recent-orders">
					<?php foreach ( $recent_orders as $order ) : ?>
						<?php
						$date       = $order->get_date_created();
						$item_names = array();
						foreach ( $order->get_items() as $item ) {
							$item_names[] = $item->get_name();
						}
						?>
						<a class="account-recent-order" href="<?php echo esc_url( $order->get_view_order_url() ); ?>">
							<span class="account-recent-order__number">№ <?php echo esc_html( $order->get_order_number() ); ?></span>
							<span class="account-recent-order__name"><?php echo esc_html( implode( ', ', array_slice( $item_names, 0, 2 ) ) ); ?></span>
							<span class="account-order-status account-order-status--<?php echo esc_attr( sanitize_html_class( $order->get_status() ) ); ?>"><?php echo esc_html( wc_get_order_status_name( $order->get_status() ) ); ?></span>
							<span class="account-recent-order__meta"><?php echo esc_html( $date ? wc_format_datetime( $date, 'd.m.Y' ) : '' ); ?> · <?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></span>
						</a>
					<?php endforeach; ?>
				</div>
			<?php else : ?>
				<div class="account-dashboard-card__empty">
					<span class="account-dashboard-card__empty-mark" aria-hidden="true">
						<svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="10" r="4" stroke="currentColor" stroke-width="1.6" /><path d="M11.5 12H19M17 12V15M14.5 12V14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
					</span>
					<h4>Заказов пока нет</h4>
					<p class="account-dashboard-card__desktop-copy">После первой покупки здесь появятся состав заказа, его сумма и статус.</p>
					<p class="account-dashboard-card__mobile-copy">Здесь доступны история покупок и данные для активации.</p>
					<a class="button account-dashboard-card__desktop-action" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>">Перейти в каталог <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3.25 8H12.75M9 4.25L12.75 8L9 11.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg></a>
					<a class="button account-dashboard-card__mobile-action" href="<?php echo esc_url( wc_get_account_endpoint_url( 'orders' ) ); ?>">Мои покупки <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3.25 8H12.75M9 4.25L12.75 8L9 11.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg></a>
				</div>
			<?php endif; ?>
		</section>

		<aside class="account-dashboard-card account-dashboard-card--details">
			<header class="account-dashboard-card__header">
				<div><h3>Данные покупателя</h3></div>
			</header>
			<dl class="account-profile-summary">
				<div><dt>E-mail</dt><dd><?php echo esc_html( $current_user->user_email ); ?></dd></div>
				<div><dt>Телефон</dt><dd><?php echo esc_html( get_user_meta( $customer_id, 'billing_phone', true ) ?: 'Не указан' ); ?></dd></div>
			</dl>
			<a class="account-dashboard-card__edit" href="<?php echo esc_url( wc_get_account_endpoint_url( 'edit-account' ) ); ?>">
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9.75 3.25L12.75 6.25M2.75 13.25L4 9.5L10.75 2.75C11.16 2.34 11.84 2.34 12.25 2.75L13.25 3.75C13.66 4.16 13.66 4.84 13.25 5.25L6.5 12L2.75 13.25Z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" /></svg>
				<span>Изменить данные</span>
			</a>
		</aside>
	</div>
</section>

<?php
do_action( 'woocommerce_account_dashboard' );
do_action( 'woocommerce_before_my_account' );
do_action( 'woocommerce_after_my_account' );
