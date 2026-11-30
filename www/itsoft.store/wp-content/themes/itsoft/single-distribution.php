<?php
/**
 * Single distribution page.
 *
 * @package itsoft
 */

get_header();

the_post();
$distribution_id = get_the_ID();
$files           = itsoft_dist_get_files( $distribution_id );
$summary         = itsoft_dist_get_summary( $distribution_id );
$gallery         = function_exists( 'get_field' ) ? get_field( 'gallery' ) : array();
$requirements    = function_exists( 'get_field' ) ? get_field( 'system_requirements' ) : array();
$steps           = function_exists( 'get_field' ) ? get_field( 'installation_steps' ) : array();
$before_install  = function_exists( 'get_field' ) ? trim( (string) get_field( 'before_installation' ) ) : '';
$product_obj     = function_exists( 'get_field' ) ? get_field( 'product_link' ) : null;
$linked_product  = $product_obj && function_exists( 'wc_get_product' ) ? wc_get_product( $product_obj->ID ) : null;
$archive_url     = get_post_type_archive_link( 'distribution' );
$primary_image   = has_post_thumbnail() ? get_the_post_thumbnail_url( $distribution_id, 'large' ) : '';
if ( ! $primary_image && is_array( $gallery ) && ! empty( $gallery[0]['sizes']['large'] ) ) {
	$primary_image = $gallery[0]['sizes']['large'];
}
$active_files  = array_values( array_filter( $files, static function ( $file ) { return 'active' === $file['status']; } ) );
$display_title = trim( (string) preg_replace( array( '/^Образ\s+/ui', '/\s+скачать$/ui' ), '', get_the_title() ) );
$license_url   = $linked_product ? get_permalink( $linked_product->get_id() ) : add_query_arg( [ 's' => $display_title, 'post_type' => 'product' ], home_url( '/' ) );
$category_terms = get_the_terms( $distribution_id, 'download' );
$main_category  = '';
foreach ( is_array( $category_terms ) ? $category_terms : [] as $category_term ) {
	if ( 0 === $category_term->parent ) {
		$main_category = $category_term->name;
		break;
	}
}
$letter_source = trim( (string) preg_replace( '/^Microsoft\s+/ui', '', $display_title ) );
$product_mark  = function_exists( 'mb_substr' ) ? mb_strtoupper( mb_substr( $letter_source, 0, 1 ) ) : strtoupper( substr( $letter_source, 0, 1 ) );
$picker_files  = array();
$languages     = array();
$architectures = array();
$is_project_download = 'microsoft-project-2021-professional' === get_post_field( 'post_name', $distribution_id );
$project_download    = null;
foreach ( $active_files as $file ) {
	$language     = trim( (string) $file['language'] );
	$architecture = trim( (string) $file['architecture'] );
	if ( $language ) {
		$languages[ strtolower( $language ) ] = $language;
	}
	if ( $architecture ) {
		$architectures[ strtolower( $architecture ) ] = $architecture;
	}
	$picker_file = array(
		'label'        => $file['label'] ?: __( 'Установочный файл', 'itsoft' ),
		'language'     => strtolower( $language ),
		'architecture' => strtolower( $architecture ),
		'format'       => strtoupper( (string) $file['file_format'] ),
		'source'       => (string) $file['source_name'],
		'url'          => 'permanent' === $file['link_mode'] && ! empty( $file['permanent_url'] ) ? itsoft_dist_get_public_url( $file ) : '',
		'protected'    => 'temporary' === $file['link_mode'],
	);
	$picker_files[] = $picker_file;

	if ( $is_project_download && ! $project_download && $picker_file['url'] && empty( $file['last_error'] )
		&& preg_match( '/^русский$/ui', $language ) && 'x64' === $picker_file['architecture'] && 'IMG' === $picker_file['format'] ) {
		$project_download = $picker_file;
	}
}
$single_download = ! $is_project_download && 1 === count( $picker_files ) ? $picker_files[0] : null;
$mobile_download = $project_download ?: $single_download;
$has_gallery     = is_array( $gallery ) && count( $gallery ) > 1;
$mobile_image    = $primary_image;
if ( $is_project_download ) {
	$mobile_image = wp_get_attachment_image_url( itsoft_dist_get_preview_image_id( $distribution_id ), 'distribution-thumb' ) ?: $primary_image;
}
?>
<main class="distribution-single distribution-surface<?php echo $is_project_download ? ' distribution-single--project' : ''; ?>">
	<div class="grid-container distribution-single__shell">
		<nav class="breadcrumbs distribution-breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( $is_project_download ) : ?>
				<span class="distribution-breadcrumbs__compact">
					<a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Главная', 'itsoft' ); ?></a>
					<span aria-hidden="true">/</span>
					<span aria-current="page"><?php esc_html_e( 'Дистрибутив', 'itsoft' ); ?></span>
				</span>
			<?php endif; ?>
			<?php kama_breadcrumbs( ' ' ); ?>
		</nav>
		<h1 class="distribution-single-mobile-title"><?php esc_html_e( 'Дистрибутив', 'itsoft' ); ?></h1>
		<section class="distribution-mobile-card" aria-labelledby="distribution-mobile-product">
			<div class="distribution-mobile-card__category">
				<?php if ( $mobile_image ) : ?><img src="<?php echo esc_url( $mobile_image ); ?>" width="44" height="44" alt=""><?php endif; ?>
				<?php if ( $main_category ) : ?><span><?php echo esc_html( $main_category ); ?></span><?php endif; ?>
			</div>
			<h2 id="distribution-mobile-product"><?php echo esc_html( $display_title ); ?></h2>
			<p><?php esc_html_e( 'Дистрибутив для Windows. Для активации потребуется лицензия.', 'itsoft' ); ?></p>
			<div class="distribution-mobile-card__actions">
				<?php if ( $mobile_download && $mobile_download['url'] ) : ?>
					<?php if ( $project_download ) : ?>
						<p><?php printf( esc_html__( 'Формат · %s · Русский · x64', 'itsoft' ), esc_html( $project_download['format'] ) ); ?></p>
					<?php elseif ( $mobile_download['format'] ) : ?>
						<p><?php printf( esc_html__( 'Формат · %s', 'itsoft' ), esc_html( $mobile_download['format'] ) ); ?></p>
					<?php endif; ?>
					<a class="distribution-mobile-card__primary" href="<?php echo esc_url( $mobile_download['url'] ); ?>" rel="nofollow"><?php esc_html_e( 'Скачать дистрибутив ↓', 'itsoft' ); ?></a>
				<?php elseif ( $single_download && $single_download['protected'] ) : ?>
					<p><?php esc_html_e( 'Ссылка выдаётся администратором на 24 часа.', 'itsoft' ); ?></p>
				<?php elseif ( $picker_files ) : ?>
					<a class="distribution-mobile-card__primary" href="#distribution-file-options"><?php esc_html_e( 'Выбрать файл ↓', 'itsoft' ); ?></a>
				<?php else : ?>
					<p><?php esc_html_e( 'Файлы проходят проверку.', 'itsoft' ); ?></p>
				<?php endif; ?>
				<a class="distribution-mobile-card__secondary" href="<?php echo esc_url( $license_url ); ?>"><?php esc_html_e( 'Найти лицензию', 'itsoft' ); ?></a>
				<a class="distribution-mobile-card__archive" href="<?php echo esc_url( $archive_url ); ?>"><?php esc_html_e( '← Все дистрибутивы', 'itsoft' ); ?></a>
				<?php if ( $project_download ) : ?>
					<button type="button" class="distribution-mobile-card__disclosure" data-mobile-disclosure aria-controls="distribution-file-options" aria-expanded="false" hidden><?php esc_html_e( 'Другие варианты скачивания', 'itsoft' ); ?></button>
				<?php endif; ?>
				<?php if ( $is_project_download ) : ?>
					<button type="button" class="distribution-mobile-card__disclosure" data-mobile-disclosure aria-controls="distribution-installation product-reviews<?php echo $has_gallery ? ' distribution-screenshots' : ''; ?>" aria-expanded="false" hidden><?php esc_html_e( 'Установка и отзывы', 'itsoft' ); ?></button>
				<?php endif; ?>
			</div>
		</section>

		<header class="distribution-single-hero distribution-single-hero--paper">
			<span class="distribution-single-hero__mark" aria-hidden="true"><?php if ( $primary_image ) : ?><img src="<?php echo esc_url( $primary_image ); ?>" width="72" height="72" alt=""><?php else : ?><?php echo esc_html( $product_mark ?: '↓' ); ?><?php endif; ?></span>
			<div class="distribution-single-hero__content">
				<h1><?php echo esc_html( $display_title ); ?></h1>
				<p><?php esc_html_e( 'Образ для Windows', 'itsoft' ); ?> <span aria-hidden="true">·</span> <?php printf( esc_html__( 'Обновлено %s', 'itsoft' ), esc_html( get_the_modified_date( 'd.m.Y' ) ) ); ?></p>
				<div class="distribution-single-hero__meta">
					<span><?php esc_html_e( 'Обновлено', 'itsoft' ); ?>: <strong><?php echo esc_html( get_the_modified_date( 'd.m.Y' ) ); ?></strong></span>
					<span><?php esc_html_e( 'Вариантов', 'itsoft' ); ?>: <strong><?php echo esc_html( (string) count( array_filter( $files, static function ( $file ) { return 'active' === $file['status']; } ) ) ); ?></strong></span>
					<?php if ( ! empty( $summary['sources'] ) ) : ?><span><?php esc_html_e( 'Источник', 'itsoft' ); ?>: <strong><?php echo esc_html( implode( ', ', $summary['sources'] ) ); ?></strong></span><?php endif; ?>
				</div>
			</div>
		</header>

		<?php if ( $picker_files ) : ?>
			<section id="distribution-file-options" class="distribution-paper-picker" data-distribution-picker data-files="<?php echo esc_attr( wp_json_encode( $picker_files ) ); ?>">
				<div class="distribution-paper-picker__options">
					<h2><?php esc_html_e( 'Параметры установки', 'itsoft' ); ?></h2>
					<?php if ( $languages ) : ?><div class="distribution-paper-picker__row"><strong><?php esc_html_e( 'Язык программы', 'itsoft' ); ?></strong><div data-picker-group="language">
						<?php foreach ( $languages as $value => $label ) : ?><button type="button" data-picker-value="<?php echo esc_attr( $value ); ?>"><?php echo esc_html( $label ); ?></button><?php endforeach; ?>
					</div></div><?php endif; ?>
					<?php if ( $architectures ) : ?><div class="distribution-paper-picker__row"><strong><?php esc_html_e( 'Разрядность', 'itsoft' ); ?></strong><div data-picker-group="architecture">
						<?php foreach ( $architectures as $value => $label ) : ?><button type="button" data-picker-value="<?php echo esc_attr( $value ); ?>"><?php echo esc_html( strtoupper( $label ) ); ?></button><?php endforeach; ?>
					</div></div><?php endif; ?>
					<p class="distribution-paper-picker__hint">ⓘ <?php esc_html_e( 'Если программа уже установлена, выберите ту же разрядность.', 'itsoft' ); ?></p>
				</div>
				<aside class="distribution-paper-picker__selected">
					<h2><?php esc_html_e( 'Выбранный файл', 'itsoft' ); ?></h2>
					<strong data-picker-summary></strong>
					<p><span><?php esc_html_e( 'Источник', 'itsoft' ); ?></span><b data-picker-source></b></p>
					<a href="#" data-picker-download rel="nofollow"><?php esc_html_e( 'Скачать образ', 'itsoft' ); ?> <span data-picker-format></span> ↓</a>
					<span class="distribution-paper-picker__protected" data-picker-protected hidden><?php esc_html_e( 'Ссылка выдаётся администратором на 24 часа.', 'itsoft' ); ?></span>
				</aside>
			</section>
		<?php endif; ?>

		<div id="distribution-installation" class="distribution-single__layout">
			<div class="distribution-single__main">
				<section class="distribution-download-panel distribution-download-panel--fallback" aria-labelledby="distribution-files-title" <?php echo $picker_files ? 'hidden' : ''; ?>>
					<div class="distribution-download-panel__head">
						<div><span><?php esc_html_e( 'Шаг 1', 'itsoft' ); ?></span><h2 id="distribution-files-title"><?php esc_html_e( 'Выберите файл', 'itsoft' ); ?></h2></div>
						<p><?php esc_html_e( 'Постоянные ссылки проходят через безопасный внутренний маршрут; защищённые выдаются администратором на 24 часа.', 'itsoft' ); ?></p>
					</div>
					<?php if ( $files ) : ?>
						<div class="distribution-file-list">
							<?php foreach ( $files as $file ) : ?>
								<?php $is_available = 'active' === $file['status']; ?>
								<article class="distribution-file <?php echo $is_available ? '' : 'is-disabled'; ?>">
									<div class="distribution-file__main">
										<strong><?php echo esc_html( $file['label'] ?: __( 'Установочный файл', 'itsoft' ) ); ?></strong>
										<div class="distribution-file__tags">
											<?php if ( $file['language'] ) : ?><span><?php echo esc_html( $file['language'] ); ?></span><?php endif; ?>
											<?php if ( $file['architecture'] ) : ?><span><?php echo esc_html( strtoupper( $file['architecture'] ) ); ?></span><?php endif; ?>
											<?php if ( $file['file_format'] ) : ?><span><?php echo esc_html( strtoupper( $file['file_format'] ) ); ?></span><?php endif; ?>
											<?php if ( $file['file_size'] ) : ?><span><?php echo esc_html( itsoft_dist_format_size( $file['file_size'] ) ); ?></span><?php endif; ?>
										</div>
										<?php if ( $file['checksum_sha256'] ) : ?><code title="SHA-256">SHA-256: <?php echo esc_html( substr( $file['checksum_sha256'], 0, 16 ) ); ?>…</code><?php endif; ?>
									</div>
									<div class="distribution-file__action">
										<?php if ( ! $is_available ) : ?>
											<span class="distribution-file__unavailable"><?php esc_html_e( 'Временно недоступно', 'itsoft' ); ?></span>
										<?php elseif ( 'temporary' === $file['link_mode'] ) : ?>
											<span class="distribution-file__protected">🔒 <?php esc_html_e( 'Ссылка выдаётся на 24 часа', 'itsoft' ); ?></span>
										<?php else : ?>
											<a class="distribution-file__download" href="<?php echo esc_url( itsoft_dist_get_public_url( $file ) ); ?>" rel="nofollow"><?php esc_html_e( 'Скачать', 'itsoft' ); ?><span aria-hidden="true">↓</span></a>
										<?php endif; ?>
									</div>
								</article>
							<?php endforeach; ?>
						</div>
					<?php else : ?>
						<div class="distribution-empty"><h3><?php esc_html_e( 'Файлы проходят проверку', 'itsoft' ); ?></h3><p><?php esc_html_e( 'Мы не показываем кнопку, пока администратор не подтвердит корректный источник.', 'itsoft' ); ?></p></div>
					<?php endif; ?>
				</section>

				<section class="distribution-instructions" aria-labelledby="distribution-instructions-title">
					<div class="distribution-section-heading">
						<div><span><?php esc_html_e( 'Шаг 2', 'itsoft' ); ?></span><h2 id="distribution-instructions-title"><?php esc_html_e( 'Установка программы', 'itsoft' ); ?></h2></div>
					</div>
					<?php if ( $before_install ) : ?><div class="distribution-instructions__before"><?php echo wp_kses_post( wpautop( $before_install ) ); ?></div><?php endif; ?>
					<?php if ( is_array( $steps ) && $steps ) : ?>
						<ol class="distribution-steps">
							<?php foreach ( $steps as $index => $step ) : ?>
								<li class="distribution-step">
									<span class="distribution-step__number"><?php echo esc_html( (string) ( $index + 1 ) ); ?></span>
									<div class="distribution-step__content">
										<h3><?php echo esc_html( $step['title'] ?? sprintf( __( 'Шаг %d', 'itsoft' ), $index + 1 ) ); ?></h3>
										<?php if ( ! empty( $step['text'] ) ) : ?><div><?php echo wp_kses_post( $step['text'] ); ?></div><?php endif; ?>
										<?php if ( ! empty( $step['image']['url'] ) ) : ?><img src="<?php echo esc_url( $step['image']['url'] ); ?>" alt="<?php echo esc_attr( $step['image']['alt'] ?? '' ); ?>" loading="lazy"><?php endif; ?>
										<?php if ( ! empty( $step['note'] ) ) : ?><aside class="distribution-step__note distribution-step__note--<?php echo esc_attr( $step['note_type'] ?? 'info' ); ?>"><?php echo esc_html( $step['note'] ); ?></aside><?php endif; ?>
									</div>
								</li>
							<?php endforeach; ?>
						</ol>
					<?php elseif ( trim( get_the_content() ) ) : ?>
						<div class="distribution-instructions__legacy-content"><?php the_content(); ?></div>
					<?php else : ?>
						<div class="distribution-empty"><h3><?php esc_html_e( 'Инструкция готовится', 'itsoft' ); ?></h3><p><?php esc_html_e( 'Перед установкой сверяйтесь с официальной документацией производителя.', 'itsoft' ); ?></p></div>
					<?php endif; ?>
				</section>
			</div>

			<aside class="distribution-single__aside">
				<?php if ( is_array( $requirements ) && $requirements ) : ?>
					<section class="distribution-side-card"><h2><?php esc_html_e( 'Системные требования', 'itsoft' ); ?></h2><dl>
						<?php foreach ( $requirements as $requirement ) : ?><div><dt><?php echo esc_html( $requirement['pc_part'] ?? '' ); ?></dt><dd><?php echo esc_html( $requirement['property'] ?? '' ); ?></dd></div><?php endforeach; ?>
					</dl></section>
				<?php endif; ?>
				<?php if ( $linked_product ) : ?>
					<section class="distribution-side-card distribution-side-card--product">
						<span><?php esc_html_e( 'Нужен ключ активации?', 'itsoft' ); ?></span>
						<h2><?php echo esc_html( $linked_product->get_name() ); ?></h2>
						<strong><?php echo wp_kses_post( $linked_product->get_price_html() ); ?></strong>
						<a href="<?php echo esc_url( get_permalink( $linked_product->get_id() ) ); ?>"><?php esc_html_e( 'Перейти к лицензии', 'itsoft' ); ?> →</a>
					</section>
				<?php endif; ?>
				<section class="distribution-side-card distribution-side-card--help"><h2><?php esc_html_e( 'Перед скачиванием', 'itsoft' ); ?></h2><ul><li><?php esc_html_e( 'Проверьте язык и разрядность системы.', 'itsoft' ); ?></li><li><?php esc_html_e( 'Сохраните важные данные.', 'itsoft' ); ?></li><li><?php esc_html_e( 'Используйте только подходящий ключ активации.', 'itsoft' ); ?></li></ul></section>
			</aside>
		</div>

		<?php if ( $has_gallery ) : ?>
			<section id="distribution-screenshots" class="distribution-gallery" aria-labelledby="distribution-gallery-title"><h2 id="distribution-gallery-title"><?php esc_html_e( 'Скриншоты', 'itsoft' ); ?></h2><div>
				<?php foreach ( array_slice( $gallery, 0, 6 ) as $index => $image ) : ?>
					<?php $image_label = sprintf( __( 'Открыть скриншот %1$d: %2$s', 'itsoft' ), $index + 1, get_the_title() ); ?>
					<a href="<?php echo esc_url( $image['url'] ); ?>" data-fancybox="distribution" aria-label="<?php echo esc_attr( $image_label ); ?>"><img src="<?php echo esc_url( $image['sizes']['medium_large'] ?? $image['url'] ); ?>" alt="<?php echo esc_attr( ! empty( $image['alt'] ) ? $image['alt'] : $image_label ); ?>" loading="lazy"></a>
				<?php endforeach; ?>
			</div></section>
		<?php endif; ?>

		<?php get_template_part( 'template-parts/distribution-reviews' ); ?>
		<a class="distribution-single__back" href="<?php echo esc_url( $archive_url ); ?>"><?php esc_html_e( '← Вернуться к дистрибутивам', 'itsoft' ); ?></a>
	</div>
</main>
<?php get_footer(); ?>
