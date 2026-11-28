<?php
/**
 * Shared brand mark and wordmark.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

$variant = isset( $args['variant'] ) && 'light' === $args['variant'] ? ' brand-logo--light' : '';
$image   = $variant ? '/assets/images/brand-logo.svg' : '/assets/images/paper/wordmark.svg';
?>
<span class="brand-logo<?php echo esc_attr( $variant ); ?>">
	<img class="brand-logo__image" src="<?php echo esc_url( get_template_directory_uri() . $image ); ?>" alt="Айтисофт" width="<?php echo $variant ? '2003' : '890'; ?>" height="<?php echo $variant ? '465' : '186'; ?>">
</span>
