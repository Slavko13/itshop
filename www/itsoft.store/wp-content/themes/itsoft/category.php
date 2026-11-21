<?php
/** Category article archive. */
get_header();
$category = get_queried_object();
?>
<main class="articles-paper">
	<div class="grid-container articles-paper__shell">
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
		</nav>
		<header class="articles-paper__intro">
			<h1><?php single_cat_title(); ?></h1>
			<div><?php echo wp_kses_post( get_field( 'short_description', $category ) ?: category_description() ); ?></div>
		</header>
		<?php if ( have_posts() ) : ?>
			<div class="articles-paper__grid">
				<?php while ( have_posts() ) : ?>
					<?php the_post(); ?>
					<article class="item-posts__item articles-paper__card">
						<a class="item-posts__link articles-paper__cover" href="<?php the_permalink(); ?>"><?php itsoft_article_thumbnail(); ?></a>
						<div class="item-posts__info articles-paper__content">
							<div class="item-posts__status articles-paper__meta"><span><?php single_cat_title(); ?></span><time datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y' ) ); ?></time></div>
							<a class="item-posts__title articles-paper__title" href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
							<a class="articles-paper__read" href="<?php the_permalink(); ?>"><?php esc_html_e( 'Читать статью ↗', 'itsoft' ); ?></a>
						</div>
					</article>
				<?php endwhile; ?>
			</div>
			<?php the_posts_pagination(); ?>
		<?php else : ?>
			<div class="articles-paper__empty"><?php esc_html_e( 'Записей в этой категории нет.', 'itsoft' ); ?></div>
		<?php endif; ?>
	</div>
</main>
<?php get_footer(); ?>
