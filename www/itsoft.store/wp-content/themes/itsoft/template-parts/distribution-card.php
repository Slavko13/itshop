<?php
/**
 * Distribution card shared by download landing, taxonomy and archive.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

$distribution_id = get_the_ID();
$summary         = function_exists( 'itsoft_dist_get_summary' ) ? itsoft_dist_get_summary( $distribution_id ) : array();
$terms           = get_the_terms( $distribution_id, 'download' );
$term_slugs      = array();

if ( is_array( $terms ) ) {
	foreach ( $terms as $term ) {
		$term_slugs[] = $term->slug;
	}
}

$search_text = strtolower( wp_strip_all_tags( get_the_title() . ' ' . implode( ' ', $summary['languages'] ?? array() ) . ' ' . implode( ' ', $summary['architectures'] ?? array() ) ) );
$display_title = preg_replace( [ '/^Образ\s+/ui', '/\s+скачать$/ui' ], '', get_the_title() );
?>
<article
	class="distribution-card"
	data-distribution-card
	data-category="<?php echo esc_attr( implode( ' ', $term_slugs ) ); ?>"
	data-search="<?php echo esc_attr( $search_text ); ?>"
	data-language="<?php echo esc_attr( implode( '|', $summary['languages'] ?? array() ) ); ?>"
	data-architecture="<?php echo esc_attr( implode( '|', $summary['architectures'] ?? array() ) ); ?>"
	data-title="<?php echo esc_attr( strtolower( wp_strip_all_tags( get_the_title() ) ) ); ?>"
	data-modified="<?php echo esc_attr( get_the_modified_date( 'U' ) ); ?>"
>
	<span class="distribution-card__paper-icon" aria-hidden="true">
		<?php if ( has_post_thumbnail() ) : ?>
			<?php the_post_thumbnail( 'distribution-thumb', [ 'alt' => '', 'loading' => 'lazy' ] ); ?>
		<?php else : ?>
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="4" y="2" width="16" height="20" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8m-8 4h8m-8 4h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
		<?php endif; ?>
	</span>
	<div class="distribution-card__body">
		<h2 class="distribution-card__title"><a href="<?php the_permalink(); ?>"><?php echo esc_html( $display_title ); ?></a></h2>
		<div class="distribution-card__eyebrow"><span><?php esc_html_e( 'Дистрибутив · Windows', 'itsoft' ); ?></span></div>
		<div class="distribution-card__tags" aria-label="<?php esc_attr_e( 'Доступные варианты', 'itsoft' ); ?>">
			<?php foreach ( array_slice( $summary['languages'] ?? array(), 0, 2 ) as $language ) : ?>
				<span><?php echo esc_html( $language ); ?></span>
			<?php endforeach; ?>
			<?php foreach ( array_slice( $summary['architectures'] ?? array(), 0, 2 ) as $architecture ) : ?>
				<span><?php echo esc_html( strtoupper( $architecture ) ); ?></span>
			<?php endforeach; ?>
			<?php foreach ( array_slice( $summary['formats'] ?? array(), 0, 1 ) as $format ) : ?>
				<span><?php echo esc_html( $format ); ?></span>
			<?php endforeach; ?>
		</div>
	</div>
	<div class="distribution-card__footer">
		<a class="distribution-card__button" href="<?php the_permalink(); ?>">
			<?php esc_html_e( 'Подробнее', 'itsoft' ); ?><span aria-hidden="true">→</span>
		</a>
	</div>
</article>
