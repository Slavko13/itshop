<?php
/**
 * Download taxonomy archive.
 *
 * @package itsoft
 */

get_header();

$current_term     = get_queried_object();
$term_description = $current_term instanceof WP_Term ? term_description( $current_term->term_id, 'download' ) : '';
$use_short_intro  = $current_term instanceof WP_Term && in_array( $current_term->slug, array( 'microsoft-office', 'ofisnye-prilozheniya' ), true );
$intro            = ! $use_short_intro && $term_description
	? wp_trim_words( wp_strip_all_tags( $term_description ), 38, '…' )
	: __( 'Выберите установочный файл для нужной версии программы.', 'itsoft' );
$term_url = $current_term instanceof WP_Term ? get_term_link( $current_term ) : '';
$term_url = is_string( $term_url ) && '' !== $term_url ? $term_url : get_post_type_archive_link( 'distribution' );
$searching = '' !== itsoft_distribution_search_text();
?>
<main class="distribution-taxonomy distribution-surface">
	<div class="grid-container distribution-taxonomy__shell">
		<nav class="breadcrumbs distribution-breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php kama_breadcrumbs( ' ' ); ?>
		</nav>

		<header class="distribution-page-head">
			<h1><?php single_term_title(); ?></h1>
			<p class="distribution-page-head__description"><?php echo esc_html( $intro ); ?></p>
		</header>

		<?php get_template_part( 'template-parts/distribution-search-form', null, [ 'action' => $term_url ] ); ?>

		<?php get_template_part( 'template-parts/distribution-category-nav', null, [ 'current_term' => $current_term ] ); ?>

		<?php if ( have_posts() ) : ?>
			<section class="distribution-paper-list">
				<h2><?php esc_html_e( 'Доступные дистрибутивы', 'itsoft' ); ?></h2>
				<div class="distribution-grid" data-distribution-grid>
					<?php while ( have_posts() ) : the_post(); ?><?php get_template_part( 'template-parts/distribution-card' ); ?><?php endwhile; ?>
				</div>
			</section>
			<?php the_posts_pagination( [ 'prev_text' => __( '← Назад', 'itsoft' ), 'next_text' => __( 'Дальше →', 'itsoft' ) ] ); ?>
		<?php elseif ( $searching ) : ?>
			<?php get_template_part( 'template-parts/distribution-search-empty', null, [ 'clear_url' => $term_url ] ); ?>
		<?php else : ?>
			<div class="distribution-empty"><h2><?php esc_html_e( 'В этой категории пока нет доступных файлов', 'itsoft' ); ?></h2><p><?php esc_html_e( 'Мы добавим дистрибутивы после проверки источников.', 'itsoft' ); ?></p></div>
		<?php endif; ?>
		<?php if ( $use_short_intro && $term_description && trim( wp_strip_all_tags( $term_description ) ) !== $intro ) : ?>
			<div class="distribution-taxonomy__description"><?php echo wp_kses_post( $term_description ); ?></div>
		<?php endif; ?>
	</div>
</main>
<?php get_footer(); ?>
