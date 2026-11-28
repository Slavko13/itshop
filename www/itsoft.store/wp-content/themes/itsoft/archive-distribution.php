<?php
/**
 * Archive template for all distributions.
 *
 * @package itsoft
 */

get_header();

$searching = '' !== itsoft_distribution_search_text();
?>
<main class="distribution-archive distribution-surface">
	<div class="grid-container distribution-archive__shell">
		<nav class="breadcrumbs distribution-breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( $searching ) : ?>
				<a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Главная', 'itsoft' ); ?></a> / <span aria-current="page"><?php esc_html_e( 'Поиск дистрибутивов', 'itsoft' ); ?></span>
			<?php else : ?>
				<?php kama_breadcrumbs( ' ' ); ?>
			<?php endif; ?>
		</nav>
		<header class="distribution-page-head">
			<h1><?php if ( $searching ) { esc_html_e( 'Поиск дистрибутивов', 'itsoft' ); } else { post_type_archive_title(); } ?></h1>
			<p><?php esc_html_e( 'Выберите установочный файл для нужной версии программы.', 'itsoft' ); ?></p>
		</header>
		<?php get_template_part( 'template-parts/distribution-search-form' ); ?>
		<?php if ( ! $searching ) : ?>
			<?php get_template_part( 'template-parts/distribution-category-nav' ); ?>
		<?php endif; ?>
		<?php if ( have_posts() ) : ?>
			<section class="distribution-paper-list">
				<h2><?php esc_html_e( 'Все дистрибутивы', 'itsoft' ); ?></h2>
				<div class="distribution-grid" data-distribution-grid>
					<?php while ( have_posts() ) : the_post(); ?><?php get_template_part( 'template-parts/distribution-card' ); ?><?php endwhile; ?>
				</div>
			</section>
			<?php the_posts_pagination( [ 'prev_text' => __( '← Назад', 'itsoft' ), 'next_text' => __( 'Дальше →', 'itsoft' ) ] ); ?>
		<?php elseif ( $searching ) : ?>
			<?php get_template_part( 'template-parts/distribution-search-empty' ); ?>
		<?php else : ?>
			<div class="distribution-empty"><h2><?php esc_html_e( 'Дистрибутивы пока не опубликованы', 'itsoft' ); ?></h2></div>
		<?php endif; ?>
	</div>
</main>
<?php get_footer(); ?>
