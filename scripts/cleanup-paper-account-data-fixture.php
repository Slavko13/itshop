<?php
/** Remove disposable local Paper account/order/license fixtures. */

if ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) {
	WP_CLI::error( 'Paper account fixtures are allowed only on localhost.' );
}

$state_option = 'itsoft_paper_account_data_fixture';
$state        = get_option( $state_option, array() );
if ( ! is_array( $state ) ) {
	$state = array();
}

global $wpdb;

$pool_id    = absint( $state['pool_id'] ?? 0 );
$product_id = absint( $state['product_id'] ?? 0 );
$order_ids  = array_values( array_unique( array_filter( array_map( 'absint', (array) ( $state['order_ids'] ?? array() ) ) ) ) );

$tagged_order_ids = function_exists( 'wc_get_orders' ) ? wc_get_orders(
	array(
		'limit'      => -1,
		'meta_key'   => '_itsoft_paper_fixture',
		'meta_value' => 'account-data',
		'return'     => 'ids',
	)
) : array();
$order_ids = array_values( array_unique( array_merge( $order_ids, array_map( 'absint', $tagged_order_ids ) ) ) );

$assignments   = $wpdb->prefix . 'itsoft_license_assignments';
$keys          = $wpdb->prefix . 'itsoft_license_keys';
$pools         = $wpdb->prefix . 'itsoft_license_pools';
$mappings      = $wpdb->prefix . 'itsoft_license_product_pools';
$events        = $wpdb->prefix . 'itsoft_license_events';
$order_numbers = $wpdb->prefix . 'itsoft_license_order_numbers';

foreach ( $order_ids as $order_id ) {
	$wpdb->delete( $assignments, array( 'order_id' => $order_id ), array( '%d' ) );
	$wpdb->delete( $events, array( 'order_id' => $order_id ), array( '%d' ) );
	$wpdb->delete( $order_numbers, array( 'order_id' => $order_id ), array( '%d' ) );
	$order = wc_get_order( $order_id );
	if ( $order ) {
		$order->delete( true );
	}
}

if ( $product_id > 0 ) {
	$current_mapping = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$mappings} WHERE product_id = %d", $product_id ), ARRAY_A );
	if ( $current_mapping && ( $pool_id < 1 || $pool_id === (int) $current_mapping['pool_id'] ) ) {
		$wpdb->delete( $mappings, array( 'product_id' => $product_id ), array( '%d' ) );
	}

	$original_mapping = $state['original_mapping'] ?? null;
	if ( is_array( $original_mapping ) && ! empty( $original_mapping['product_id'] ) ) {
		$wpdb->replace(
			$mappings,
			array(
				'product_id'       => absint( $original_mapping['product_id'] ),
				'pool_id'          => absint( $original_mapping['pool_id'] ),
				'fulfillment_mode' => sanitize_key( (string) $original_mapping['fulfillment_mode'] ),
				'created_at'       => (string) $original_mapping['created_at'],
				'updated_at'       => (string) $original_mapping['updated_at'],
			),
			array( '%d', '%d', '%s', '%s', '%s' )
		);
	}
}

if ( $pool_id > 0 ) {
	$wpdb->delete( $assignments, array( 'pool_id' => $pool_id ), array( '%d' ) );
	$wpdb->delete( $events, array( 'pool_id' => $pool_id ), array( '%d' ) );
	$wpdb->delete( $keys, array( 'pool_id' => $pool_id ), array( '%d' ) );
	$wpdb->delete( $pools, array( 'id' => $pool_id ), array( '%d' ) );
}

require_once ABSPATH . 'wp-admin/includes/user.php';
foreach ( (array) ( $state['user_ids'] ?? array() ) as $user ) {
	if ( is_array( $user ) && ! empty( $user['created'] ) && ! empty( $user['id'] ) ) {
		wp_delete_user( absint( $user['id'] ) );
	}
}

delete_option( $state_option );
WP_CLI::success( sprintf( 'Removed %d account fixture orders and pool %d.', count( $order_ids ), $pool_id ) );
