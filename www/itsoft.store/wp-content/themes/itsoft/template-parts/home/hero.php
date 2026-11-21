<?php
/**
 * Native, responsive home hero.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

$front_page_id = (int) get_option( 'page_on_front' );
$shop_url      = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/shop/' );
$acf           = function_exists( 'get_field' );

$title = $acf ? trim( (string) get_field( 'home_hero_title', $front_page_id ) ) : '';
$text  = $acf ? trim( (string) get_field( 'home_hero_text', $front_page_id ) ) : '';

$title = $title ?: __( 'Лицензионное ПО без переплат', 'itsoft' );
$default_text = __( 'Лицензии для Windows, Office и других программ. Ключ активации придёт на email после оплаты.', 'itsoft' );
if ( '' === $text || __( 'Подберите программу, оплатите заказ и получите электронный ключ на e-mail.', 'itsoft' ) === $text ) {
	$text = $default_text;
}
$text  = preg_replace( '/\s*Для физических товаров[^.]*\.?/iu', '', $text );

$primary_label = $acf ? trim( (string) get_field( 'home_hero_primary_label', $front_page_id ) ) : '';
$primary_url   = $acf ? trim( (string) get_field( 'home_hero_primary_url', $front_page_id ) ) : '';

if ( '' === $primary_label || __( 'Выбрать программу', 'itsoft' ) === $primary_label ) {
	$primary_label = __( 'Выбрать лицензию', 'itsoft' );
}
$primary_url   = $primary_url ?: $shop_url;
?>

<section class="home-hero" aria-labelledby="home-hero-title">
	<div class="grid-container home-hero__grid">
		<div class="home-hero__content">
			<h1 class="home-hero__title" id="home-hero-title">
				<?php if ( __( 'Лицензионное ПО без переплат', 'itsoft' ) === $title ) : ?>
					<span><?php esc_html_e( 'Лицензионное ПО', 'itsoft' ); ?></span>
					<em><?php esc_html_e( 'без переплат', 'itsoft' ); ?></em>
				<?php else : ?>
					<?php echo esc_html( $title ); ?>
				<?php endif; ?>
			</h1>
			<p class="home-hero__text"><?php echo esc_html( $text ); ?></p>
			<div class="home-hero__actions">
				<a class="home-hero__button home-hero__button--primary" href="<?php echo esc_url( $primary_url ); ?>">
					<span><?php echo esc_html( $primary_label ); ?></span>
					<i aria-hidden="true">→</i>
				</a>
			</div>
		</div>

		<div class="home-hero__visual" aria-hidden="true">
			<div class="license-envelope">
				<div class="license-envelope__card license-envelope__card--windows">
					<strong>Microsoft Windows 11</strong><small>Ключ активации</small>
				</div>
				<div class="license-envelope__card license-envelope__card--office">
					<strong>Microsoft Office</strong><small>Ключ активации ·•••••</small>
				</div>
				<div class="license-envelope__card license-envelope__card--ai">
					<strong>Нейросети</strong><small>Ключ доступа</small>
				</div>
				<div class="license-envelope__back"></div>
				<div class="license-envelope__front"><span>Айтисофт</span></div>
			</div>
		</div>
	</div>

</section>

