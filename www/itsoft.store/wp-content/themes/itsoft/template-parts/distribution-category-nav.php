<?php
/** Navigation for the distribution archive and its published categories. */

defined( 'ABSPATH' ) || exit;

$current_term = $args['current_term'] ?? null;
$categories   = get_terms( [ 'taxonomy' => 'download', 'parent' => 0, 'hide_empty' => true ] );
?>
<nav class="distribution-paper-tabs" aria-label="<?php esc_attr_e( 'Категории дистрибутивов', 'itsoft' ); ?>">
	<a href="<?php echo esc_url( get_post_type_archive_link( 'distribution' ) ); ?>"<?php echo $current_term ? '' : ' class="is-active" aria-current="page"'; ?>><?php esc_html_e( 'Все программы', 'itsoft' ); ?></a>
	<?php if ( ! is_wp_error( $categories ) ) : ?>
		<?php foreach ( $categories as $category ) : ?>
			<?php
			$link = get_term_link( $category );
			if ( is_wp_error( $link ) ) {
				continue;
			}
			$is_current = $current_term instanceof WP_Term && $category->term_id === $current_term->term_id;
			$is_active  = $is_current || ( $current_term instanceof WP_Term && term_is_ancestor_of( $category, $current_term, 'download' ) );
			?>
			<a href="<?php echo esc_url( $link ); ?>"<?php echo $is_active ? ' class="is-active"' : ''; ?><?php echo $is_current ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $category->name ); ?></a>
		<?php endforeach; ?>
	<?php endif; ?>
</nav>
