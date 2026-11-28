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
$default_text_intro = __( 'Ключи для Windows, Office и нейросетей.', 'itsoft' );
$default_text_delivery = __( 'После оплаты пришлём ключ и инструкцию на e-mail.', 'itsoft' );
$default_text = $default_text_intro . ' ' . $default_text_delivery;
$superseded_texts = array(
	'',
	__( 'Подберите программу, оплатите заказ и получите электронный ключ на e-mail.', 'itsoft' ),
	__( 'Лицензии для Windows, Office и других программ. Ключ активации придёт на email после оплаты.', 'itsoft' ),
);
if ( in_array( $text, $superseded_texts, true ) ) {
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
			<p class="home-hero__text">
				<?php if ( $default_text === $text ) : ?>
					<span><?php echo esc_html( $default_text_intro ); ?></span><br class="home-hero__text-break" />
					<span><?php echo esc_html( $default_text_delivery ); ?></span>
				<?php else : ?>
					<?php echo esc_html( $text ); ?>
				<?php endif; ?>
			</p>
			<div class="home-hero__actions">
				<a class="home-hero__button home-hero__button--primary" href="<?php echo esc_url( $primary_url ); ?>">
					<span><?php echo esc_html( $primary_label ); ?></span>
					<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12H20M13 5L20 12L13 19" /></svg>
				</a>
			</div>
		</div>

		<div class="home-hero__visual" aria-hidden="true" data-paper-component="10FK-0:hero-illustration">
			<?php $hero_asset = get_template_directory_uri() . '/assets/images/paper/home-hero/'; ?>
			<img class="home-hero__pixel-shadow" src="<?php echo esc_url( $hero_asset . 'pixel-shadow.svg' ); ?>" alt="" />
			<img class="home-hero__envelope-back" src="<?php echo esc_url( $hero_asset . 'envelope-back.png' ); ?>" alt="" />
			<img class="home-hero__license home-hero__license--windows" src="<?php echo esc_url( $hero_asset . 'license-windows.png' ); ?>" alt="" />
			<img class="home-hero__license home-hero__license--ai" src="<?php echo esc_url( $hero_asset . 'license-ai.png' ); ?>" alt="" />
			<img class="home-hero__license home-hero__license--office" src="<?php echo esc_url( $hero_asset . 'license-office.png' ); ?>" alt="" />
			<img class="home-hero__envelope-front" src="<?php echo esc_url( $hero_asset . 'envelope-front.png' ); ?>" alt="" />
			<img class="home-hero__envelope-logo" src="<?php echo esc_url( $hero_asset . 'envelope-logo.svg' ); ?>" alt="" />
			<img class="home-hero__envelope-mark" src="<?php echo esc_url( $hero_asset . 'envelope-mark.png' ); ?>" alt="" />
			<img class="home-hero__mobile-composition" src="<?php echo esc_url( $hero_asset . 'mobile-composition.png' ); ?>" alt="" />
		</div>
	</div>

</section>

