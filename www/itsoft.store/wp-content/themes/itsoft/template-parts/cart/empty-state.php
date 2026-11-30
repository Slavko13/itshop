<?php
/**
 * Reusable branded empty-cart content.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

$shop_url = function_exists( 'wc_get_page_id' ) && wc_get_page_id( 'shop' ) > 0
	? wc_get_page_permalink( 'shop' )
	: home_url( '/' );
?>

<h1 class="cart-empty-state__title"><?php esc_html_e( 'Корзина', 'itsoft' ); ?></h1>
<section class="cart-empty cart-empty-state wc-empty-cart-message" aria-labelledby="cart-empty-title">
	<div class="cart-empty-state__body">
		<div class="cart-empty-state__visual" aria-hidden="true">
			<svg class="cart-empty-state__desktop" width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" focusable="false">
				<path d="M3.5 8h4.8l3.6 18h17.2l3.5-13H9.4" stroke-width="2" />
				<circle cx="14.5" cy="31.8" r="2" stroke-width="1.8" />
				<circle cx="27.2" cy="31.8" r="2" stroke-width="1.8" />
				<path d="M22 3.5v7m-3.5-3.5h7" stroke-width="1.8" />
			</svg>
			<svg class="cart-empty-state__mobile" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">
				<path d="M5 8h14l2 13H3L5 8ZM8 9V7a4 4 0 0 1 8 0v2" />
			</svg>
		</div>

		<h2 id="cart-empty-title"><span class="cart-empty-state__desktop"><?php esc_html_e( 'В корзине пока пусто', 'itsoft' ); ?></span><span class="cart-empty-state__mobile"><?php esc_html_e( 'Корзина пуста', 'itsoft' ); ?></span></h2>
		<p><span class="cart-empty-state__desktop"><?php esc_html_e( 'Выберите программу в каталоге и добавьте её в корзину.', 'itsoft' ); ?></span><span class="cart-empty-state__mobile"><?php esc_html_e( 'Добавьте нужную лицензию из каталога.', 'itsoft' ); ?></span></p>

		<a class="cart-empty-state__button" href="<?php echo esc_url( apply_filters( 'woocommerce_return_to_shop_redirect', $shop_url ) ); ?>">
			<span><?php esc_html_e( 'Перейти в каталог', 'itsoft' ); ?></span>
			<svg class="cart-action-arrow__desktop" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3.5 10h12m-4.5-4.5 4.5 4.5-4.5 4.5"/></svg>
			<span class="cart-action-arrow__mobile" aria-hidden="true">→</span>
		</a>
	</div>

	<ul class="cart-empty-state__benefits" aria-label="<?php esc_attr_e( 'Преимущества магазина', 'itsoft' ); ?>">
		<li><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 7.5v5l3.1 1.8"/><circle cx="12" cy="12" r="8.5"/></svg><?php esc_html_e( 'Быстрое оформление', 'itsoft' ); ?></li>
		<li><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 3 7.8 3v5.4c0 4.3-3 7.9-7.8 10-4.8-2.1-7.8-5.7-7.8-10V6L12 3Zm-3.3 8.9 2.1 2.2 4.5-4.7"/></svg><?php esc_html_e( 'Безопасная оплата', 'itsoft' ); ?></li>
		<li><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4.5 7 7.5 5.6L19.5 7"/></svg><?php esc_html_e( 'Заказ и ключи на e-mail', 'itsoft' ); ?></li>
	</ul>
</section>
