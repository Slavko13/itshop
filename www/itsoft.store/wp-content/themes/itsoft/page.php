<?php
/** Generic and legal page template. */
get_header();

while ( have_posts() ) :
	the_post();
	$slug       = get_post_field( 'post_name', get_the_ID() );
	$is_legal   = in_array( $slug, [ 'terms', 'privacy', 'offer' ], true );
	$is_privacy = 'privacy' === $slug;
	$page_html  = apply_filters( 'the_content', get_the_content() );
	$toc_items  = [];
	$section_no = 0;

	if ( $is_privacy ) {
		$site_address = untrailingslashit( home_url() );
		// The opening paragraph from WordPress can contain the address from when it was first published.
		$page_html = preg_replace_callback(
			'~(Наш адрес сайта:\s*)(?:<a\b[^>]*>https?://[^<]+</a>|https?://[^\s<]+?)(?=\.(?:\s|<|$)|\s|<|$)~iu',
			static function ( $match ) use ( $site_address ) {
				return $match[1] . sprintf( '<a href="%s">%s</a>', esc_url( $site_address ), esc_html( $site_address ) );
			},
			$page_html,
			1
		);
	}

	if ( $is_legal ) {
		$pattern = false !== stripos( $page_html, '<li' ) ? '/<li\b([^>]*)>(.*?)<\/li>/is' : '/<h2\b([^>]*)>(.*?)<\/h2>/is';
		$page_html = preg_replace_callback(
			$pattern,
			static function ( $match ) use ( &$toc_items, &$section_no ) {
				++$section_no;
				$body  = $match[2];
				$title = '';
				if ( preg_match( '/<strong\b[^>]*>(.*?)<\/strong>/is', $body, $strong ) ) {
					$title = trim( wp_strip_all_tags( $strong[1] ) );
				}
				if ( '' === $title ) {
					$plain = trim( wp_strip_all_tags( preg_replace( '/<br\s*\/?>/i', "\n", $body ) ) );
					$title = trim( preg_split( '/\R|\d+\.\d+\./u', $plain, 2 )[0] ?? '' );
				}
				if ( '' === $title ) {
					$title = sprintf( __( 'Раздел %d', 'itsoft' ), $section_no );
				}
				$id          = 'legal-section-' . $section_no;
				$toc_items[] = [ 'id' => $id, 'title' => $title ];
				$tag         = str_starts_with( strtolower( $match[0] ), '<h2' ) ? 'h2' : 'li';
				$attributes  = preg_replace( '/\s+id=("|\').*?\1/i', '', $match[1] );
				return sprintf( '<%1$s%2$s id="%3$s">%4$s</%1$s>', $tag, $attributes, esc_attr( $id ), $body );
			},
			$page_html
		);
	}

	$plain_content = wp_strip_all_tags( $page_html );
	if ( preg_match( '/(?:действует|вступает в силу)\s+с\s+(\d{1,2}\s+[а-яё]+\s+\d{4}(?:\s+г\.)?|\d{1,2}\.\d{1,2}\.\d{4})/iu', $plain_content, $date_match ) ) {
		$legal_date = sprintf( __( 'Действует с %s', 'itsoft' ), $date_match[1] );
	} else {
		$legal_date = sprintf( __( 'Обновлено %s', 'itsoft' ), get_the_modified_date( 'j F Y' ) );
	}
	?>
	<main class="<?php echo esc_attr( $is_legal ? 'legal-paper legal-paper--' . $slug : 'content-paper' ); ?>">
		<div class="grid-container <?php echo esc_attr( $is_legal ? 'legal-paper__shell' : 'content-paper__shell' ); ?>">
			<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
				<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
			</nav>
			<header class="<?php echo esc_attr( $is_legal ? 'legal-paper__header' : 'content-paper__header' ); ?>">
				<h1><?php the_title(); ?></h1>
				<?php if ( 'offer' === $slug ) : ?>
					<p><?php esc_html_e( 'Условия покупки электронных лицензионных ключей.', 'itsoft' ); ?></p>
				<?php elseif ( $is_legal && ! $is_privacy ) : ?>
					<p><?php echo esc_html( $legal_date ); ?></p>
				<?php endif; ?>
			</header>
			<?php if ( $is_legal ) : ?>
				<div class="legal-paper__layout">
					<?php if ( $toc_items ) : ?>
						<nav class="legal-paper__toc" aria-label="<?php esc_attr_e( 'Содержание документа', 'itsoft' ); ?>">
							<h2><?php esc_html_e( 'Содержание', 'itsoft' ); ?></h2>
							<?php foreach ( $toc_items as $index => $item ) : ?>
								<a href="#<?php echo esc_attr( $item['id'] ); ?>"><?php echo esc_html( ( $index + 1 ) . '. ' . preg_replace( '/^\d+[\.\)]\s*/u', '', $item['title'] ) ); ?></a>
							<?php endforeach; ?>
						</nav>
					<?php endif; ?>
					<article class="legal-paper__content">
						<?php echo wp_kses_post( $page_html ); ?>
						<?php if ( $is_privacy ) : ?><p class="legal-paper__updated"><?php echo esc_html( $legal_date ); ?></p><?php endif; ?>
					</article>
				</div>
			<?php else : ?>
				<article class="content-paper__content"><?php echo wp_kses_post( $page_html ); ?></article>
			<?php endif; ?>
		</div>
	</main>
	<?php
endwhile;

get_footer();
