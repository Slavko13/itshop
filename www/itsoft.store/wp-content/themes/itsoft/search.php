<?php
/**
 * Search results.
 *
 * @package itsoft
 */

$requested_post_type = get_query_var( 'post_type' );
$is_product_search   = 'product' === $requested_post_type;

if ( $is_product_search && function_exists( 'wc_get_template' ) ) {
	get_header();
	do_action( 'woocommerce_before_main_content' );
	wc_get_template( 'partials/catalog-archive.php' );
	do_action( 'woocommerce_after_main_content' );
	get_footer( 'shop' );
	return;
}

get_header();

global $wp_query;
$query_text     = trim( get_search_query( false ) );
$has_query_text = '' !== $query_text;
$has_results    = have_posts();
?>
<main class="itsoft-search">
	<div class="grid-container">
		<nav class="breadcrumbs" aria-label="Хлебные крошки">
			<ol class="breadcrumbs__list">
				<li class="breadcrumbs__item"><a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Главная', 'itsoft' ); ?></a></li>
				<li class="breadcrumbs__item breadcrumbs__item_current" aria-current="page"><span aria-hidden="true">/</span> <?php esc_html_e( 'Результаты поиска', 'itsoft' ); ?></li>
			</ol>
		</nav>

		<header class="itsoft-search__head">
			<div class="itsoft-search__heading">
				<h1 class="itsoft-search__title"><?php esc_html_e( 'Результаты поиска', 'itsoft' ); ?></h1>
				<?php if ( $has_results ) : ?><p class="itsoft-search__count">
					<?php
					if ( $has_query_text ) {
						$result_count = (int) $wp_query->found_posts;
						$result_message = itsoft_plural_form(
							$result_count,
							array(
								__( 'По запросу «%1$s» найден %2$s результат.', 'itsoft' ),
								__( 'По запросу «%1$s» найдено %2$s результата.', 'itsoft' ),
								__( 'По запросу «%1$s» найдено %2$s результатов.', 'itsoft' ),
							)
						);
						echo esc_html( sprintf( $result_message, $query_text, number_format_i18n( $result_count ) ) );
					} else {
						echo esc_html__( 'Введите название программы, версии или лицензии.', 'itsoft' );
					}
					?>
				</p><?php endif; ?>
			</div>
		</header>
		<div class="itsoft-search__bar">
			<?php get_template_part( 'template-parts/search-inline', null, array( 'query' => $query_text ) ); ?>
		</div>

		<?php if ( ! $has_query_text ) : ?>
			<section class="itsoft-search__empty" aria-labelledby="itsoft-empty-search-title">
				<span class="itsoft-search__empty-icon" aria-hidden="true">
					<svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
						<circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.7" />
						<path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
					</svg>
				</span>
				<h2 id="itsoft-empty-search-title">Что будем искать?</h2>
				<p>Например: Windows 11, Office 2021 или Microsoft Visio.</p>
			</section>
		<?php elseif ( $has_results ) : ?>
			<div class="itsoft-search__grid">
				<?php $GLOBALS['itsoft_prioritize_next_catalog_image'] = 1 === max( 1, (int) get_query_var( 'paged' ) ); ?>
				<?php while ( have_posts() ) : the_post(); ?>
					<?php if ( 'product' === get_post_type() ) : ?>
						<?php
						$GLOBALS['product'] = wc_get_product( get_the_ID() ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited
						wc_get_template( 'content-product-card.php', array( 'search_card' => true ) );
						?>
					<?php else : ?>
						<article class="itsoft-search-article">
							<span class="itsoft-search-article__type">Статья</span>
							<h2 class="itsoft-search-article__title"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
							<p class="itsoft-search-article__excerpt"><?php echo esc_html( wp_trim_words( get_the_excerpt(), 24 ) ); ?></p>
						</article>
					<?php endif; ?>
				<?php endwhile; ?>
			</div>

			<?php if ( (int) $wp_query->max_num_pages > 1 ) : ?>
				<nav class="itsoft-search__pagination" aria-label="Страницы результатов">
					<?php
					echo wp_kses_post(
						paginate_links(
							array(
								'total'   => (int) $wp_query->max_num_pages,
								'current' => max( 1, (int) get_query_var( 'paged' ) ),
								'prev_text' => __( '← Назад', 'itsoft' ),
								'next_text' => __( 'Дальше →', 'itsoft' ),
							)
						)
					);
					?>
				</nav>
			<?php endif; ?>
		<?php else : ?>
			<section class="itsoft-search__empty" aria-labelledby="itsoft-no-results-title">
				<span class="itsoft-search__empty-icon" aria-hidden="true">
					<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.6"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
				</span>
				<h2 id="itsoft-no-results-title">Ничего не найдено</h2>
				<p><?php echo esc_html( sprintf( 'По запросу «%s» результатов нет. Проверьте написание или введите другое название.', $query_text ) ); ?></p>
				<div class="itsoft-search__empty-actions">
					<a class="itsoft-search__catalog-link btn" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>">Перейти в каталог <span aria-hidden="true">→</span></a>
					<a class="itsoft-search__clear-link" href="<?php echo esc_url( home_url( '/?s=' ) ); ?>">Очистить запрос</a>
				</div>
			</section>
		<?php endif; ?>
	</div>
</main>
<?php
wp_reset_postdata();
get_footer();
