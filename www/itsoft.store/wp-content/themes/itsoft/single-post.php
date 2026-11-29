<?php
/**
 * Single article template.
 *
 * @package itsoft
 */

get_header();

while ( have_posts() ) :
	the_post();
	$current_id   = get_the_ID();
	$categories   = get_the_category( $current_id );
	$current_cat  = $categories[0] ?? null;
	$archive_page = get_pages(
		[
			'meta_key'   => '_wp_page_template',
			'meta_value' => 'page-all-posts.php',
			'number'     => 1,
		]
	);
	$archive_url  = ! empty( $archive_page ) ? get_permalink( $archive_page[0] ) : home_url( '/' );
	$previous     = get_previous_post( true );
	$next         = get_next_post( true );

	$related_args = [
		'post_type'           => 'post',
		'post__not_in'        => [ $current_id ],
		'posts_per_page'      => 6,
		'ignore_sticky_posts' => 1,
		'no_found_rows'       => true,
	];
	if ( $current_cat ) {
		$related_args['cat'] = $current_cat->term_id;
	}
	$related = new WP_Query( $related_args );
	$related_posts = $related->posts;
	$post_slug       = (string) get_post_field( 'post_name', $current_id );
	$paper_cover     = itsoft_get_paper_archive_cover( $post_slug );
	$windows_offline = 'ustanovka-windows-11-bez-interneta-i-akkaunta-microsoft' === $post_slug;
	$breadcrumbs_args = [];
	if ( $windows_offline ) {
		$breadcrumbs_args['title_patt'] = sprintf(
			'<li class="breadcrumbs__item breadcrumbs__item_current" aria-current="page"><span class="breadcrumbs__current"><span class="article-paper__crumb-full" itemprop="name">%%s</span><span class="article-paper__crumb-short">%s</span></span></li>',
			esc_html__( 'Windows 11', 'itsoft' )
		);
	}
	?>
	<main class="article-paper">
		<div class="grid-container article-paper__shell">
			<header class="article-paper__header">
				<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
					<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?>
						<?php kama_breadcrumbs( ' ', [], $breadcrumbs_args ); ?>
					<?php endif; ?>
				</nav>
				<h1><?php the_title(); ?></h1>
				<div class="article-paper__meta">
					<?php if ( $current_cat ) : ?>
						<a href="<?php echo esc_url( get_category_link( $current_cat->term_id ) ); ?>"><?php echo esc_html( $current_cat->name ); ?></a>
					<?php else : ?>
						<span><?php esc_html_e( 'Статьи', 'itsoft' ); ?></span>
					<?php endif; ?>
					<time datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y' ) ); ?></time>
				</div>
			</header>

			<div class="article-paper__layout">
				<article class="article article-paper__content">
					<?php if ( $paper_cover ) : ?>
						<img class="article-paper__feature" src="<?php echo esc_url( $paper_cover['src'] ); ?>" width="792" height="520" alt="" fetchpriority="high" decoding="async">
					<?php endif; ?>
					<?php
					$legacy_cover_id = $windows_offline && $paper_cover ? get_post_thumbnail_id( $current_id ) : 0;
					if ( $legacy_cover_id ) {
						// The Paper cover replaces the featured image embedded before the introduction.
						$remove_legacy_cover = static function ( $content ) use ( $legacy_cover_id ) {
							$pattern = '~\A(\s*<p\b[^>]*>\s*)<img\b(?=[^>]*\sclass\s*=\s*["\'][^"\']*\bwp-image-' . absint( $legacy_cover_id ) . '\b)[^>]*>~i';
							return preg_replace( $pattern, '$1', $content, 1 ) ?? $content;
						};
						add_filter( 'the_content', $remove_legacy_cover, 8 );
						the_content();
						remove_filter( 'the_content', $remove_legacy_cover, 8 );
					} else {
						the_content();
					}
					?>
					<nav class="article-paper__pager" aria-label="<?php esc_attr_e( 'Навигация по статьям', 'itsoft' ); ?>">
						<a href="<?php echo esc_url( $archive_url ); ?>">← <?php esc_html_e( 'Все статьи', 'itsoft' ); ?></a>
						<?php if ( $next ) : ?>
							<a href="<?php echo esc_url( get_permalink( $next ) ); ?>"><?php esc_html_e( 'Следующая статья', 'itsoft' ); ?> →</a>
						<?php elseif ( $previous ) : ?>
							<a href="<?php echo esc_url( get_permalink( $previous ) ); ?>"><?php esc_html_e( 'Предыдущая статья', 'itsoft' ); ?> →</a>
						<?php endif; ?>
					</nav>
				</article>

				<?php if ( ! empty( $related_posts ) ) : ?>
					<aside class="article-paper__aside">
						<h2><?php esc_html_e( 'Читайте также', 'itsoft' ); ?></h2>
						<?php foreach ( array_slice( $related_posts, 0, 3 ) as $related_post ) : ?>
							<a href="<?php echo esc_url( get_permalink( $related_post ) ); ?>"><?php echo esc_html( get_the_title( $related_post ) ); ?></a>
						<?php endforeach; ?>
					</aside>
				<?php endif; ?>
			</div>

			<?php if ( ! empty( $related_posts ) ) : ?>
				<section class="article-paper__related">
					<h2><?php esc_html_e( 'Другие статьи', 'itsoft' ); ?></h2>
					<div class="article-paper__related-grid">
						<?php foreach ( array_slice( $related_posts, 0, 3 ) as $related_post ) : ?>
							<?php $related_cover = itsoft_get_paper_archive_cover( $related_post->post_name ); ?>
							<article class="articles-paper__card">
								<a class="articles-paper__cover" href="<?php echo esc_url( get_permalink( $related_post ) ); ?>" aria-label="<?php echo esc_attr( get_the_title( $related_post ) ); ?>">
									<?php if ( $related_cover ) : ?>
										<img src="<?php echo esc_url( $related_cover['src'] ); ?>" alt="" loading="lazy" decoding="async">
									<?php else : ?>
										<?php itsoft_article_thumbnail( $related_post->ID ); ?>
									<?php endif; ?>
								</a>
								<div class="articles-paper__content">
									<div class="articles-paper__meta"><span><?php esc_html_e( 'Статьи', 'itsoft' ); ?></span><time datetime="<?php echo esc_attr( get_the_date( 'c', $related_post ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y', $related_post ) ); ?></time></div>
									<a class="articles-paper__title" href="<?php echo esc_url( get_permalink( $related_post ) ); ?>"><?php echo esc_html( get_the_title( $related_post ) ); ?></a>
									<a class="articles-paper__read" href="<?php echo esc_url( get_permalink( $related_post ) ); ?>"><?php esc_html_e( 'Читать статью ↗', 'itsoft' ); ?></a>
								</div>
							</article>
						<?php endforeach; ?>
					</div>
				</section>
			<?php endif; ?>
		</div>
	</main>
	<?php
	wp_reset_postdata();
endwhile;

get_footer();
