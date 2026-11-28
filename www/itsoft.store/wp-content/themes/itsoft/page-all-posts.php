<?php
/**
 * Template Name: Все статьи
 *
 * @package itsoft
 */

get_header();

$page_title       = '';
$page_description = '';
while ( have_posts() ) {
	the_post();
	$page_title       = get_the_title();
	$page_description = get_the_content();
}

$paged       = max( 1, (int) get_query_var( 'paged' ), (int) get_query_var( 'page' ) );
$posts_query = new WP_Query(
	[
		'post_type'           => 'post',
		'paged'               => $paged,
		'posts_per_page'      => 9,
		'ignore_sticky_posts' => 1,
	]
);
?>

<main class="articles-paper articles-paper--index">
	<div class="grid-container articles-paper__shell">
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?>
				<?php kama_breadcrumbs( ' ' ); ?>
			<?php endif; ?>
		</nav>

		<header class="articles-paper__intro">
			<h1><?php echo esc_html( $page_title ?: __( 'Статьи', 'itsoft' ) ); ?></h1>
			<?php if ( $page_description ) : ?>
				<div><?php echo wp_kses_post( apply_filters( 'the_content', $page_description ) ); ?></div>
			<?php else : ?>
				<p class="articles-paper__intro-wide"><?php esc_html_e( 'Инструкции по установке, активации и выбору лицензий.', 'itsoft' ); ?></p>
				<p class="articles-paper__intro-compact"><?php esc_html_e( 'Инструкции по покупке и активации.', 'itsoft' ); ?></p>
			<?php endif; ?>
		</header>

		<?php if ( $posts_query->have_posts() ) : ?>
			<div class="blog-grid" data-blog-grid data-current-page="<?php echo esc_attr( $paged ); ?>" data-max-pages="<?php echo esc_attr( (int) $posts_query->max_num_pages ); ?>">
				<div class="category-posts blog-grid__list articles-paper__grid">
					<?php while ( $posts_query->have_posts() ) : ?>
						<?php
						$posts_query->the_post();
						$categories = get_the_category();
						$category   = $categories[0] ?? null;
						$cover      = itsoft_get_paper_archive_cover( (string) get_post_field( 'post_name' ) );
						?>
						<article class="item-posts__item articles-paper__card">
							<a class="item-posts__link articles-paper__cover" href="<?php the_permalink(); ?>" aria-label="<?php echo esc_attr( get_the_title() ); ?>">
								<?php if ( $cover ) : ?>
									<img class="item-posts__thumb" src="<?php echo esc_url( $cover['src'] ); ?>" width="394" height="260" alt="" decoding="async" loading="<?php echo 0 === $posts_query->current_post && 1 === $paged ? 'eager' : 'lazy'; ?>">
								<?php else : ?>
									<?php itsoft_article_thumbnail(); ?>
								<?php endif; ?>
							</a>
							<div class="item-posts__info articles-paper__content">
								<div class="item-posts__status articles-paper__meta">
									<?php if ( $cover && ! $cover['dated'] ) : ?>
										<span><?php esc_html_e( 'Статьи и инструкции', 'itsoft' ); ?></span>
									<?php else : ?>
										<?php if ( ! $cover && $category ) : ?><span><?php echo esc_html( $category->name ); ?></span><?php endif; ?>
										<time datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y' ) ); ?></time>
									<?php endif; ?>
								</div>
								<a class="item-posts__title articles-paper__title" href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
								<a class="articles-paper__read" href="<?php the_permalink(); ?>"><?php esc_html_e( 'Читать статью ↗', 'itsoft' ); ?></a>
							</div>
						</article>
					<?php endwhile; ?>
				</div>
				<div class="blog-grid__status" aria-live="polite"></div>
				<div class="blog-grid__sentinel" aria-hidden="true"></div>
			</div>
		<?php else : ?>
			<div class="articles-paper__empty"><?php esc_html_e( 'Статей пока нет.', 'itsoft' ); ?></div>
		<?php endif; ?>
	</div>
</main>

<?php
wp_reset_postdata();
get_footer();
