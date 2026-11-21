<?php
/**
 * Plugin Name: ITSOFT SEO Safety
 * Description: Prevents optional tools from turning real 404 responses into soft-404 home redirects.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

/**
 * A real 404 page must keep its 404 status. Redirecting every missing URL to
 * the home page hides broken links from people and creates soft-404 signals
 * for search engines. Keep all other Curio SEO tools unchanged.
 *
 * @param mixed $settings Curio SEO tools option.
 *
 * @return mixed
 */
function itsoft_disable_redirect_404_home( $settings ) {
	if ( ! is_array( $settings ) ) {
		return $settings;
	}

	if ( ! isset( $settings['modules'] ) || ! is_array( $settings['modules'] ) ) {
		$settings['modules'] = array();
	}

	$settings['modules']['redirect_404_home'] = 0;

	return $settings;
}
add_filter( 'option_csai_tools', 'itsoft_disable_redirect_404_home', 1 );

