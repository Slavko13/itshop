<?php
/**
 * Icon for the current account recovery step.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

$icon = $args['icon'] ?? 'mail';
?>
<span class="account-recovery__icon" aria-hidden="true">
	<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
		<?php if ( 'key' === $icon ) : ?>
			<circle cx="15.5" cy="8.5" r="4.5"/>
			<path d="m12 12-8 8H2v-4l7-7"/>
		<?php elseif ( 'success' === $icon ) : ?>
			<path d="m5 12 4 4L19 6"/>
		<?php else : ?>
			<rect x="3" y="5" width="18" height="14" rx="2"/>
			<path d="m3 7 9 6 9-6"/>
		<?php endif; ?>
	</svg>
</span>
