<?php
/**
 * Checkout page with the shared purchase progress indicator.
 *
 * @package itsoft
 */

get_header();

$is_complete = function_exists( 'is_order_received_page' ) && is_order_received_page();
?>

<div class="grid-container">
	<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?>
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php kama_breadcrumbs( ' ' ); ?>
		</nav>
	<?php endif; ?>
</div>

<?php while ( have_posts() ) : the_post(); ?>

	<main class="cart-page checkout-page <?php echo $is_complete ? 'checkout-page--complete' : 'checkout-page--form'; ?>">
		<header class="cart-page__hero checkout-page__hero">
			<div class="grid-container cart-page__hero-grid">
				<div class="cart-page__heading">
					<h1 class="cart-page__title">
						<?php echo esc_html( $is_complete ? __( 'Получение заказа', 'itsoft' ) : get_the_title() ); ?>
					</h1>
					<?php if ( ! $is_complete ) : ?>
						<p class="cart-page__lead"><?php esc_html_e( 'Укажите контактные данные и выберите удобный способ оплаты.', 'itsoft' ); ?></p>
					<?php endif; ?>
				</div>

				<ol class="cart-steps" aria-label="<?php esc_attr_e( 'Этапы оформления заказа', 'itsoft' ); ?>">
					<li class="cart-steps__item cart-steps__item--complete">
						<span class="cart-steps__number"><?php echo $is_complete ? '✓' : '1'; ?></span>
						<span class="cart-steps__label"><?php esc_html_e( 'Корзина', 'itsoft' ); ?></span>
					</li>
					<li class="cart-steps__item <?php echo $is_complete ? 'cart-steps__item--complete' : 'cart-steps__item--active'; ?>"<?php echo $is_complete ? '' : ' aria-current="step"'; ?>>
						<span class="cart-steps__number"><?php echo $is_complete ? '✓' : '2'; ?></span>
						<span class="cart-steps__label"><?php esc_html_e( 'Оформление', 'itsoft' ); ?></span>
					</li>
					<li class="cart-steps__item <?php echo $is_complete ? 'cart-steps__item--active' : ''; ?>"<?php echo $is_complete ? ' aria-current="step"' : ''; ?>>
						<span class="cart-steps__number">3</span>
						<span class="cart-steps__label"><?php esc_html_e( 'Получение', 'itsoft' ); ?></span>
					</li>
				</ol>
			</div>
		</header>

		<div class="grid-container">
			<div class="checkout-page__content article">
				<?php
				// Use WooCommerce's classic checkout renderer. It keeps the native
				// checkout/payment lifecycle while allowing the Paper UI to be shared
				// by every gateway instead of depending on the Checkout Block DOM.
				echo do_shortcode( '[woocommerce_checkout]' );
				?>

			</div>
		</div>
	</main>

<?php endwhile; ?>

<?php
get_footer();
