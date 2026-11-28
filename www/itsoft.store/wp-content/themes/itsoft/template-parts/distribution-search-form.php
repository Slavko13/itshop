<?php
/** Search the full distribution archive or a specific download category. */

defined( 'ABSPATH' ) || exit;

$action = $args['action'] ?? get_post_type_archive_link( 'distribution' );
?>
<form class="distribution-tools" action="<?php echo esc_url( $action ); ?>" method="get" role="search" aria-label="<?php esc_attr_e( 'Поиск дистрибутивов', 'itsoft' ); ?>">
	<label class="distribution-tools__search" for="distribution-search-query">
		<span class="screen-reader-text"><?php esc_html_e( 'Название программы', 'itsoft' ); ?></span>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.4-4.4m2.4-5.1a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
		<input type="search" id="distribution-search-query" name="dist" value="<?php echo esc_attr( itsoft_distribution_search_text() ); ?>" placeholder="<?php esc_attr_e( 'Название программы', 'itsoft' ); ?>">
	</label>
	<button class="distribution-tools__submit" type="submit"><?php esc_html_e( 'Найти →', 'itsoft' ); ?></button>
</form>
