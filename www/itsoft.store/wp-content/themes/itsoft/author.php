<?php
/**
 * Public author archive rendered with the shared article design system.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

get_header();
$author = get_queried_object();
?>
<main class="articles-paper">
	<div class="grid-container articles-paper__shell">
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
		</nav>
		<header class="articles-paper__intro">
			<h1><?php echo esc_html( sprintf( __( 'Статьи автора %s', 'itsoft' ), $author instanceof WP_User ? $author->display_name : '' ) ); ?></h1>
			<div><?php esc_html_e( 'Материалы, инструкции и обзоры программного обеспечения.', 'itsoft' ); ?></div>
		</header>
		<?php if ( have_posts() ) : ?>
			<div class="articles-paper__grid">
				<?php while ( have_posts() ) : ?>
					<?php
					the_post();
					$categories = get_the_category();
					$category   = $categories[0] ?? null;
					?>
					<article class="item-posts__item articles-paper__card">
						<a class="item-posts__link articles-paper__cover" href="<?php the_permalink(); ?>"><?php itsoft_article_thumbnail(); ?></a>
						<div class="item-posts__info articles-paper__content">
							<div class="item-posts__status articles-paper__meta">
								<?php if ( $category ) : ?><span><?php echo esc_html( $category->name ); ?></span><?php endif; ?>
								<time datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y' ) ); ?></time>
							</div>
							<a class="item-posts__title articles-paper__title" href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
							<a class="articles-paper__read" href="<?php the_permalink(); ?>"><?php esc_html_e( 'Читать статью ↗', 'itsoft' ); ?></a>
						</div>
					</article>
				<?php endwhile; ?>
			</div>
			<?php the_posts_pagination(); ?>
		<?php else : ?>
			<div class="articles-paper__empty"><?php esc_html_e( 'У этого автора пока нет опубликованных статей.', 'itsoft' ); ?></div>
		<?php endif; ?>
	</div>
</main>
<?php get_footer(); ?>
