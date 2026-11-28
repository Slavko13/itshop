<?php
/** Shared on-page search form for results and 404. */
defined( 'ABSPATH' ) || exit;

$input_id    = $args['id'] ?? 'itsoft-search-results-input';
$query       = $args['query'] ?? '';
$placeholder = $args['placeholder'] ?? __( 'Название программы', 'itsoft' );
?>
<form class="itsoft-search__form" action="<?php echo esc_url( home_url( '/' ) ); ?>" method="get" role="search">
	<label class="screen-reader-text" for="<?php echo esc_attr( $input_id ); ?>"><?php esc_html_e( 'Поиск по сайту', 'itsoft' ); ?></label>
	<span class="itsoft-search__icon" aria-hidden="true">
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="1.7"/><path d="m15 15 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
	</span>
	<input id="<?php echo esc_attr( $input_id ); ?>" class="itsoft-search__input" type="search" name="s" value="<?php echo esc_attr( $query ); ?>" placeholder="<?php echo esc_attr( $placeholder ); ?>" required />
	<button class="itsoft-search__submit btn" type="submit"><?php esc_html_e( 'Найти', 'itsoft' ); ?> <span aria-hidden="true">→</span></button>
</form>
