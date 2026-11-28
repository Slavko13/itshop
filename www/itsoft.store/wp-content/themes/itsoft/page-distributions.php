<?php
/**
 * Template Name: Дистрибутивы
 *
 * @package itsoft
 */

get_header();

$download_terms = get_terms(
	array(
		'taxonomy'   => 'download',
		'parent'     => 0,
		'hide_empty' => false,
	)
);
$distribution_query = new WP_Query(
	array(
		'post_type'      => 'distribution',
		'post_status'    => 'publish',
		'posts_per_page' => 6,
		'orderby'        => 'modified',
		'order'          => 'DESC',
	)
);
$published_count = (int) wp_count_posts( 'distribution' )->publish;
?>

<main class="downloads-hub downloads-paper">
	<div class="grid-container downloads-paper__shell">
		<nav class="breadcrumbs downloads-paper__breadcrumbs" aria-label="Хлебные крошки"><?php kama_breadcrumbs( ' ' ); ?></nav>

		<section class="downloads-paper__hero">
			<div class="downloads-paper__hero-main">
				<h1><?php echo esc_html( get_the_title() ?: 'Скачать программы' ); ?></h1>
				<p>Найдите установочный файл по названию программы или выберите категорию.</p>
				<form class="downloads-paper__search" action="<?php echo esc_url( get_post_type_archive_link( 'distribution' ) ); ?>" method="get" role="search" aria-label="<?php esc_attr_e( 'Поиск дистрибутивов', 'itsoft' ); ?>">
					<label><span aria-hidden="true">⌕</span><span class="screen-reader-text"><?php esc_html_e( 'Название программы', 'itsoft' ); ?></span><input type="search" name="dist" placeholder="Например, Office 2021 или Visio"></label>
					<button type="submit">Найти <span aria-hidden="true">→</span></button>
				</form>
			</div>
			<div class="downloads-paper__hero-aside">
				<p><strong><?php echo esc_html( $published_count ); ?></strong> дистрибутивов</p>
				<span>В карточке программы можно выбрать язык и архитектуру, проверить системные требования и открыть инструкцию по установке и активации.</span>
			</div>
		</section>

		<?php if ( ! is_wp_error( $download_terms ) && $download_terms ) : ?>
			<section class="downloads-paper__categories" aria-labelledby="downloads-categories-title">
				<h2 id="downloads-categories-title">Категории</h2>
				<div>
					<?php foreach ( $download_terms as $term ) : ?>
						<?php $count = itsoft_dist_get_term_count( $term->term_id ); if ( $count <= 0 ) { continue; } ?>
						<a href="<?php echo esc_url( get_term_link( $term ) ); ?>">
							<span class="downloads-paper__category-icon" aria-hidden="true"><?php echo false !== stripos( $term->name, 'office' ) ? 'O' : '▦'; ?></span>
							<span><strong><?php echo esc_html( $term->name ); ?></strong><small><?php echo esc_html( $count ); ?> дистрибутивов</small></span>
							<b aria-hidden="true">→</b>
						</a>
					<?php endforeach; ?>
				</div>
			</section>
		<?php endif; ?>

		<section class="downloads-paper__latest" aria-labelledby="downloads-latest-title">
			<header><h2 id="downloads-latest-title">Недавно обновлённые</h2><a href="<?php echo esc_url( get_post_type_archive_link( 'distribution' ) ); ?>">Все дистрибутивы →</a></header>
			<div class="downloads-paper__table">
				<div class="downloads-paper__table-head"><span>Программа</span><span>Язык и архитектура</span><span>Обновлено</span><span>Доступность</span><span></span></div>
				<?php if ( $distribution_query->have_posts() ) : ?>
					<?php while ( $distribution_query->have_posts() ) : $distribution_query->the_post(); ?>
						<?php
						$summary = function_exists( 'itsoft_dist_get_summary' ) ? itsoft_dist_get_summary( get_the_ID() ) : array();
						$languages = implode( ', ', array_slice( $summary['languages'] ?? array(), 0, 2 ) );
						$architectures = implode( ', ', array_map( 'strtoupper', array_slice( $summary['architectures'] ?? array(), 0, 2 ) ) );
						$available = ! empty( $summary['file_count'] );
						?>
						<article class="downloads-paper__row">
							<a class="downloads-paper__program" href="<?php the_permalink(); ?>"><span aria-hidden="true">▤</span><strong><?php the_title(); ?></strong><small>Дистрибутив · Windows</small></a>
							<div class="downloads-paper__variants"><span><?php echo esc_html( $languages ?: '—' ); ?></span><small><?php echo esc_html( $architectures ?: '—' ); ?></small></div>
							<time datetime="<?php echo esc_attr( get_the_modified_date( 'c' ) ); ?>"><?php echo esc_html( get_the_modified_date( 'd.m.Y' ) ); ?></time>
							<span class="downloads-paper__availability<?php echo $available ? ' is-available' : ''; ?>"><?php echo $available ? esc_html( sprintf( _n( '%d вариант', '%d вариантов', (int) $summary['file_count'], 'itsoft' ), (int) $summary['file_count'] ) ) : 'Временно недоступно'; ?></span>
							<a class="downloads-paper__open" href="<?php the_permalink(); ?>">Открыть →</a>
						</article>
					<?php endwhile; wp_reset_postdata(); ?>
				<?php else : ?>
					<p class="downloads-paper__empty">Опубликованные дистрибутивы появятся здесь.</p>
				<?php endif; ?>
			</div>
		</section>
	</div>
</main>

<?php get_footer(); ?>
