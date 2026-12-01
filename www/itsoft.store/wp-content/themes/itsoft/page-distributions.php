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
$download_archive_url = get_post_type_archive_link( 'distribution' );
$program_marks = array( 'project' => 'P', 'visio' => 'V', 'office-365' => '365', 'microsoft-office' => 'O' );
?>

<main class="downloads-hub downloads-paper">
	<div class="grid-container downloads-paper__shell">
		<nav class="breadcrumbs downloads-paper__breadcrumbs" aria-label="Хлебные крошки"><?php kama_breadcrumbs( ' ' ); ?></nav>

		<section class="downloads-paper__hero">
			<div class="downloads-paper__hero-main">
				<h1><?php echo esc_html( get_the_title() ?: 'Скачать программы' ); ?></h1>
				<p><span class="downloads-paper__wide-copy"><?php esc_html_e( 'Найдите установочный файл по названию программы или выберите категорию.', 'itsoft' ); ?></span><span class="downloads-paper__compact-copy"><?php esc_html_e( 'Найдите дистрибутив для нужной версии.', 'itsoft' ); ?></span></p>
				<form class="downloads-paper__search" action="<?php echo esc_url( $download_archive_url ); ?>" method="get" role="search" aria-label="<?php esc_attr_e( 'Поиск дистрибутивов', 'itsoft' ); ?>">
					<label>
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="1.7"/><path d="m15 15 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
						<span class="screen-reader-text"><?php esc_html_e( 'Название программы', 'itsoft' ); ?></span>
						<input type="search" name="dist" placeholder="<?php esc_attr_e( 'Например, Office 2021 или Visio', 'itsoft' ); ?>">
						<span class="downloads-paper__compact-hint" aria-hidden="true"><?php esc_html_e( 'Название программы', 'itsoft' ); ?></span>
					</label>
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
					<a class="downloads-paper__all" href="<?php echo esc_url( $download_archive_url ); ?>">Все программы</a>
					<?php foreach ( $download_terms as $term ) : ?>
						<?php
						$count = itsoft_dist_get_term_count( $term->term_id );
						$term_url = get_term_link( $term );
						if ( $count <= 0 || is_wp_error( $term_url ) ) {
							continue;
						}
						$is_office = 'microsoft-office' === $term->slug;
						?>
						<a href="<?php echo esc_url( $term_url ); ?>">
							<span class="downloads-paper__category-icon<?php echo $is_office ? ' downloads-paper__category-icon--office' : ''; ?>" aria-hidden="true">
								<?php if ( $is_office ) : ?>
									<svg width="28" height="28" viewBox="0 0 24 24"><path d="m4 6.4 9.5-3.6L20 5v14l-6.5 2.2L4 17.6V6.4Z" fill="#d94e1d"/><path d="m4 6.4 9.5-3.6v18.4L4 17.6l6.2.8V6.7L4 9.2V6.4Z" fill="#f77925"/><path d="m4 9.2 6.2-2.5v11.7L4 17.6V9.2Z" fill="#fff"/></svg>
								<?php else : ?>
									<svg width="25" height="25" viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" fill="#7045e8"/><rect x="13" y="3" width="8" height="8" rx="2" fill="#ad96ee"/><rect x="3" y="13" width="8" height="8" rx="2" fill="#ad96ee"/><rect x="13" y="13" width="8" height="8" rx="2" fill="#7045e8"/></svg>
								<?php endif; ?>
							</span>
							<span><strong><?php echo esc_html( $term->name ); ?></strong><small><?php echo esc_html( $count ); ?> дистрибутивов</small></span>
							<b aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M3.5 10h12m-4.5-4.5 4.5 4.5-4.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></b>
						</a>
					<?php endforeach; ?>
				</div>
			</section>
		<?php endif; ?>

		<section class="downloads-paper__latest" aria-labelledby="downloads-latest-title">
			<header><h2 id="downloads-latest-title"><span class="downloads-paper__latest-title-desktop">Недавно обновлённые</span><span class="downloads-paper__latest-title-mobile">Все дистрибутивы</span></h2><a href="<?php echo esc_url( $download_archive_url ); ?>">Все дистрибутивы →</a></header>
			<div class="downloads-paper__table">
				<div class="downloads-paper__table-head"><span>Программа</span><span>Язык и архитектура</span><span>Обновлено</span><span>Доступность</span><span></span></div>
				<?php if ( $distribution_query->have_posts() ) : ?>
					<?php while ( $distribution_query->have_posts() ) : $distribution_query->the_post(); ?>
						<?php
						$summary = function_exists( 'itsoft_dist_get_summary' ) ? itsoft_dist_get_summary( get_the_ID() ) : array();
						$languages = implode( ', ', array_slice( $summary['languages'] ?? array(), 0, 2 ) );
						$architectures = implode( ', ', array_map( 'strtoupper', array_slice( $summary['architectures'] ?? array(), 0, 2 ) ) );
						$formats = implode( ', ', array_map( 'strtoupper', array_slice( $summary['formats'] ?? array(), 0, 1 ) ) );
						$variant_details = implode( ' · ', array_filter( array( $architectures, $formats ) ) );
						$available = ! empty( $summary['file_count'] );
						$preview_id = itsoft_dist_get_preview_image_id( get_the_ID() );
						$preview = $preview_id ? wp_get_attachment_image( $preview_id, 'distribution-thumb', false, array( 'alt' => '', 'loading' => 'lazy' ) ) : '';
						$mark_type = '';
						foreach ( array_keys( $program_marks ) as $term_slug ) {
							if ( has_term( $term_slug, 'download' ) ) {
								$mark_type = $term_slug;
								break;
							}
						}
						?>
						<article class="downloads-paper__row">
							<a class="downloads-paper__program" href="<?php the_permalink(); ?>">
								<span class="downloads-paper__program-preview<?php echo $mark_type ? ' downloads-paper__program-preview--' . esc_attr( $mark_type ) : ''; ?>" aria-hidden="true">
									<?php if ( $mark_type ) : ?><span class="downloads-paper__program-mark"><?php echo esc_html( $program_marks[ $mark_type ] ); ?></span><?php endif; ?>
									<?php if ( $preview ) : ?>
										<?php echo $preview; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- generated by wp_get_attachment_image(). ?>
									<?php else : ?>
										<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="4" y="2" width="16" height="20" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8m-8 4h8m-8 4h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
									<?php endif; ?>
								</span>
								<strong><?php the_title(); ?></strong><small>Дистрибутив · Windows</small>
								<span class="downloads-paper__program-arrow" aria-hidden="true">→</span>
							</a>
							<div class="downloads-paper__variants"><span><?php echo esc_html( $languages ?: '—' ); ?></span><?php if ( $variant_details ) : ?><small><?php echo esc_html( $variant_details ); ?></small><?php endif; ?></div>
							<time datetime="<?php echo esc_attr( get_the_modified_date( 'c' ) ); ?>"><?php echo esc_html( get_the_modified_date( 'd.m.Y' ) ); ?></time>
							<span class="downloads-paper__availability<?php echo $available ? ' is-available' : ''; ?>"><?php echo $available ? esc_html( sprintf( '%d %s', (int) $summary['file_count'], itsoft_plural_form( (int) $summary['file_count'], array( 'вариант', 'варианта', 'вариантов' ) ) ) ) : 'Временно недоступно'; ?></span>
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
