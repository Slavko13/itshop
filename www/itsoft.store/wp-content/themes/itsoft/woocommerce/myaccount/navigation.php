<?php
/**
 * Customer account navigation.
 *
 * @package itsoft
 * @version 9.3.0
 */

defined( 'ABSPATH' ) || exit;

$items = wc_get_account_menu_items();
if ( isset( $items['orders'] ) ) {
	$items['orders'] = __( 'Мои покупки', 'itsoft' );
}
$customer_id  = get_current_user_id();
$order_count  = wc_get_customer_order_count( $customer_id );
$license_count = (int) apply_filters( 'itsoft_account_license_count', 0, $customer_id );
$is_dashboard = wc_is_current_account_menu_item( 'dashboard' );

do_action( 'woocommerce_before_account_navigation' );
?>

<div class="account-nav-mobile">
	<label for="account-nav-select">Раздел кабинета</label>
	<select id="account-nav-select" data-account-nav-select>
		<?php foreach ( $items as $endpoint => $label ) : ?>
			<option
				value="<?php echo esc_url( wc_get_account_endpoint_url( $endpoint ) ); ?>"
				<?php selected( wc_is_current_account_menu_item( $endpoint ) ); ?>
				<?php echo 'customer-logout' === $endpoint ? 'data-account-logout-option' : ''; ?>
			><?php echo esc_html( $label ); ?></option>
		<?php endforeach; ?>
	</select>
</div>

<nav class="woocommerce-MyAccount-navigation account-navigation<?php echo $is_dashboard ? ' account-navigation--dashboard' : ' account-navigation--section'; ?>" aria-label="Разделы личного кабинета">
	<a class="account-navigation__profile-back" href="<?php echo esc_url( wc_get_account_endpoint_url( 'dashboard' ) ); ?>">
		<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M13.25 8H2.75M7 3.75L2.75 8L7 12.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
		<span>В личный кабинет</span>
	</a>
	<div class="account-navigation__compact">
		<strong>Личный кабинет</strong>
		<div>
			<?php foreach ( $items as $endpoint => $label ) : ?>
				<?php if ( 'customer-logout' === $endpoint ) { continue; } ?>
				<a href="<?php echo esc_url( wc_get_account_endpoint_url( $endpoint ) ); ?>"><?php echo esc_html( 'dashboard' === $endpoint ? 'Обзор' : ( 'orders' === $endpoint ? 'Мои покупки' : ( 'licenses' === $endpoint ? 'Ключи' : 'Профиль' ) ) ); ?></a>
			<?php endforeach; ?>
		</div>
	</div>
	<ul>
		<?php foreach ( $items as $endpoint => $label ) : ?>
			<li class="<?php echo esc_attr( wc_get_account_menu_item_classes( $endpoint ) ); ?>">
				<a
					href="<?php echo esc_url( wc_get_account_endpoint_url( $endpoint ) ); ?>"
					<?php echo wc_is_current_account_menu_item( $endpoint ) ? 'aria-current="page"' : ''; ?>
					<?php echo 'customer-logout' === $endpoint ? 'data-account-logout' : ''; ?>
				>
					<span class="account-navigation__icon" aria-hidden="true">
						<?php if ( 'dashboard' === $endpoint ) : ?>
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2.25" y="2.25" width="5.25" height="5.25" rx="1.2" stroke="currentColor" stroke-width="1.4" /><rect x="10.5" y="2.25" width="5.25" height="5.25" rx="1.2" stroke="currentColor" stroke-width="1.4" /><rect x="2.25" y="10.5" width="5.25" height="5.25" rx="1.2" stroke="currentColor" stroke-width="1.4" /><rect x="10.5" y="10.5" width="5.25" height="5.25" rx="1.2" stroke="currentColor" stroke-width="1.4" /></svg>
						<?php elseif ( 'orders' === $endpoint ) : ?>
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 2.5H14V15.5L12.25 14.25L10.5 15.5L8.75 14.25L7 15.5L5.5 14.25L4 15.5V2.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" /><path d="M6.5 6H11.5M6.5 9H11.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" /></svg>
						<?php elseif ( 'licenses' === $endpoint ) : ?>
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="6.25" cy="8.25" r="3.5" stroke="currentColor" stroke-width="1.4" /><path d="M9.25 10L15.25 10M13.25 10V12M11.25 10V11.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" /></svg>
						<?php elseif ( 'edit-account' === $endpoint ) : ?>
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="5.25" r="2.75" stroke="currentColor" stroke-width="1.4" /><path d="M3.75 15C3.75 12.1 6.1 10.25 9 10.25C11.9 10.25 14.25 12.1 14.25 15" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" /></svg>
						<?php else : ?>
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 3.25H4.25C3.56 3.25 3 3.81 3 4.5V13.5C3 14.19 3.56 14.75 4.25 14.75H8M11.25 5.5L14.75 9L11.25 12.5M6.75 9H14.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
						<?php endif; ?>
					</span>
					<span><?php echo esc_html( $label ); ?></span>
					<?php if ( 'orders' === $endpoint || 'licenses' === $endpoint ) : ?>
						<small class="account-navigation__count"><?php echo esc_html( 'orders' === $endpoint ? $order_count : $license_count ); ?></small>
					<?php endif; ?>
					<?php if ( 'dashboard' !== $endpoint ) : ?>
						<span class="account-navigation__arrow" aria-hidden="true">
							<?php if ( 'customer-logout' === $endpoint ) : ?>
								<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 3.25H4.25C3.56 3.25 3 3.81 3 4.5V13.5C3 14.19 3.56 14.75 4.25 14.75H8M11.25 5.5L14.75 9L11.25 12.5M6.75 9H14.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
							<?php else : ?>
								<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9H15M10.5 4.5L15 9L10.5 13.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
							<?php endif; ?>
						</span>
					<?php endif; ?>
				</a>
			</li>
		<?php endforeach; ?>
	</ul>
</nav>

<div class="account-logout-modal" data-account-logout-dialog hidden>
	<div class="account-logout-modal__backdrop" data-account-logout-cancel></div>
	<section
		class="account-logout-modal__dialog"
		role="dialog"
		aria-modal="true"
		aria-labelledby="account-logout-title"
		aria-describedby="account-logout-description"
		tabindex="-1"
	>
		<button class="account-logout-modal__close" type="button" data-account-logout-cancel aria-label="Закрыть"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg></button>
		<span class="account-logout-modal__kicker">Личный кабинет</span>
		<h2 id="account-logout-title">Выйти из аккаунта?</h2>
		<p id="account-logout-description">Для просмотра заказов и лицензионных ключей потребуется снова войти.</p>
		<div class="account-logout-modal__actions">
			<button class="account-logout-modal__stay" type="button" data-account-logout-cancel>Остаться</button>
			<a class="account-logout-modal__confirm" href="#" data-account-logout-confirm>Выйти</a>
		</div>
	</section>
</div>

<?php do_action( 'woocommerce_after_account_navigation' ); ?>
