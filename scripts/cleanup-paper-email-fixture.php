<?php
/** Remove the disposable local paid order, key, pool and mapping. */

if ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) {
	WP_CLI::error( 'Paper fixtures are allowed only on localhost.' );
}

$state = get_option( 'itsoft_paper_email_fixture_state' );
if ( ! is_array( $state ) ) {
	WP_CLI::success( 'No Paper email fixture exists.' );
	return;
}

global $wpdb;
$order_id   = absint( $state['order_id'] ?? 0 );
$pool_id    = absint( $state['pool_id'] ?? 0 );
$product_id = absint( $state['product_id'] ?? 0 );
$repository = ITSoft_LF_Plugin::instance()->repository();

$wpdb->delete( $wpdb->prefix . 'itsoft_license_assignments', array( 'order_id' => $order_id ), array( '%d' ) );
$wpdb->delete( $wpdb->prefix . 'itsoft_license_events', array( 'order_id' => $order_id ), array( '%d' ) );
$wpdb->delete( $wpdb->prefix . 'itsoft_license_events', array( 'pool_id' => $pool_id ), array( '%d' ) );
$wpdb->delete( $wpdb->prefix . 'itsoft_license_keys', array( 'pool_id' => $pool_id ), array( '%d' ) );
$wpdb->delete( $wpdb->prefix . 'itsoft_license_order_numbers', array( 'order_id' => $order_id ), array( '%d' ) );

$original = $state['original_mapping'] ?? null;
if ( is_array( $original ) && ! empty( $original['pool_id'] ) ) {
	$repository->set_product_mapping( $product_id, absint( $original['pool_id'] ), sanitize_key( $original['mode'] ?? 'manual' ), 0 );
} else {
	$repository->delete_product_mapping( $product_id, 0 );
}

$wpdb->delete( $wpdb->prefix . 'itsoft_license_pools', array( 'id' => $pool_id ), array( '%d' ) );
$order = wc_get_order( $order_id );
if ( $order ) {
	$order->delete( true );
}
delete_option( 'itsoft_paper_email_fixture_state' );

WP_CLI::success( 'Removed the Paper email fixture.' );
