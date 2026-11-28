<?php
/**
 * Branded not-found page.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

get_header();

$shop_url = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/' );
?>

<main class="not-found-page">
	<div class="grid-container not-found-page__container">
		<section class="not-found-page__card" aria-labelledby="not-found-title">
			<p class="not-found-page__code" aria-hidden="true">404</p>
			<h1 class="not-found-page__title" id="not-found-title"><?php esc_html_e( 'Страница не найдена', 'itsoft' ); ?></h1>
			<p class="not-found-page__lead"><?php esc_html_e( 'Проверьте адрес или воспользуйтесь поиском по сайту.', 'itsoft' ); ?></p>
			<?php get_template_part( 'template-parts/search-inline', null, array( 'id' => 'itsoft-not-found-search' ) ); ?>
			<div class="not-found-page__actions">
				<a class="not-found-page__button not-found-page__button--secondary" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'На главную', 'itsoft' ); ?></a>
				<a class="not-found-page__button" href="<?php echo esc_url( $shop_url ); ?>"><?php esc_html_e( 'Открыть каталог', 'itsoft' ); ?> <span aria-hidden="true">→</span></a>
			</div>
		</section>
	</div>
</main>

<?php
get_footer();

