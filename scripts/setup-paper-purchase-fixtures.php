<?php
/**
 * Create disposable local WooCommerce orders for Paper purchase-state QA.
 * Run with: wp eval-file /workspace/scripts/setup-paper-purchase-fixtures.php --allow-root
 */

if ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) {
	WP_CLI::error( 'Paper fixtures are allowed only on localhost.' );
}

if ( ! function_exists( 'wc_create_order' ) ) {
	WP_CLI::error( 'WooCommerce is unavailable.' );
}

$existing = wc_get_orders(
	array(
		'limit'      => -1,
		'meta_key'   => '_itsoft_paper_fixture',
		'meta_value' => 'purchase-state',
		'return'     => 'ids',
	)
);

foreach ( $existing as $order_id ) {
	$order = wc_get_order( $order_id );
	if ( $order ) {
		$order->delete( true );
	}
}

$coupon_code = 'paper-acceptance-10';
$coupon_id   = wc_get_coupon_id_by_code( $coupon_code );
if ( $coupon_id ) {
	$existing_coupon = new WC_Coupon( $coupon_id );
	if ( 'purchase-state' !== $existing_coupon->get_meta( '_itsoft_paper_fixture', true ) ) {
		WP_CLI::error( 'The Paper fixture coupon code is already used by a non-fixture coupon.' );
	}
	$existing_coupon->delete( true );
}

$coupon = new WC_Coupon();
$coupon->set_code( $coupon_code );
$coupon->set_discount_type( 'percent' );
$coupon->set_amount( 10 );
$coupon->set_individual_use( false );
$coupon->update_meta_data( '_itsoft_paper_fixture', 'purchase-state' );
$coupon->save();

$product = wc_get_product( 362 );
if ( ! $product ) {
	$products = wc_get_products( array( 'limit' => 1, 'status' => 'publish' ) );
	$product  = $products ? reset( $products ) : false;
}

if ( ! $product ) {
	WP_CLI::error( 'No published product is available for the fixture.' );
}

$create_order = static function ( $status ) use ( $product ) {
	$order = wc_create_order();
	$order->add_product( $product, 1 );
	$order->set_customer_id( (int) username_exists( 'paperqa' ) );
	$order->set_address(
		array(
			'first_name' => 'Paper',
			'last_name'  => 'QA',
			'email'      => 'paperqa@example.test',
			'phone'      => '+79990000000',
		),
		'billing'
	);
	$order->set_created_via( 'paper-fixture' );
	$order->update_meta_data( '_itsoft_paper_fixture', 'purchase-state' );
	$order->calculate_totals();
	$order->set_status( $status );
	$order->save();
	return $order;
};

$waiting = $create_order( 'pending' );
$failed  = $create_order( 'failed' );
$paid    = $create_order( 'processing' );
$paid->set_transaction_id( 'PAPER-QA-' . $paid->get_id() );
$paid->set_date_paid( time() );
$paid->save();

$fixture = array(
	'waiting' => $waiting->get_checkout_order_received_url(),
	'failed'  => $failed->get_checkout_order_received_url(),
	'paid'    => $paid->get_checkout_order_received_url(),
	'ids'     => array( $waiting->get_id(), $failed->get_id(), $paid->get_id() ),
	'coupon'  => $coupon_code,
);

echo wp_json_encode( $fixture, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
