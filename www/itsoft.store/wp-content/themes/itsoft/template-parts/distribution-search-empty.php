<?php
/** Empty search results for the distribution archive and its categories. */

defined( 'ABSPATH' ) || exit;

$clear_url = $args['clear_url'] ?? get_post_type_archive_link( 'distribution' );
?>
<section class="distribution-empty distribution-empty--filtered" aria-labelledby="distribution-empty-title">
	<span class="distribution-empty__icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
	<h2 id="distribution-empty-title"><?php esc_html_e( 'Ничего не найдено', 'itsoft' ); ?></h2>
	<p><?php echo esc_html( sprintf( __( 'По запросу «%s» результатов нет. Проверьте написание или введите другое название.', 'itsoft' ), itsoft_distribution_search_text() ) ); ?></p>
	<div>
		<a href="<?php echo esc_url( get_post_type_archive_link( 'distribution' ) ); ?>"><?php esc_html_e( 'Все дистрибутивы →', 'itsoft' ); ?></a>
		<a class="distribution-empty__clear" href="<?php echo esc_url( $clear_url ); ?>"><?php esc_html_e( 'Очистить запрос', 'itsoft' ); ?></a>
	</div>
</section>
