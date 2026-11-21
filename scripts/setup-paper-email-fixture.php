<?php
/** Create a disposable local paid order and send its real key email. */

if ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) {
	WP_CLI::error( 'Paper fixtures are allowed only on localhost.' );
}

if ( get_option( 'itsoft_paper_email_fixture_state' ) ) {
	WP_CLI::error( 'Clean the previous Paper email fixture first.' );
}

$product_id = 362;
$product    = wc_get_product( $product_id );
if ( ! $product ) {
	WP_CLI::error( 'Fixture product is unavailable.' );
}

$plugin     = ITSoft_LF_Plugin::instance();
$repository = $plugin->repository();
$original   = $repository->get_product_mapping( $product_id );
$pool_id    = $repository->create_pool( 'Paper Email Fixture ' . gmdate( 'YmdHis' ), 0 );
$state      = array(
	'order_id'         => 0,
	'pool_id'          => $pool_id,
	'product_id'       => $product_id,
	'original_mapping' => $original ? array( 'pool_id' => (int) $original->pool_id, 'mode' => (string) $original->fulfillment_mode ) : null,
);
update_option( 'itsoft_paper_email_fixture_state', $state, false );

$key_value  = 'PAPER-OFFICE-2026-' . strtoupper( wp_generate_password( 8, false, false ) );
$import     = $repository->import_individual_keys( $pool_id, array( $key_value ), 0 );

if ( 1 !== (int) $import['added'] ) {
	WP_CLI::error( 'Unable to import the disposable key.' );
}

$repository->set_product_mapping( $product_id, $pool_id, 'manual', 0 );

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
$order->set_created_via( 'paper-email-fixture' );
$order->update_meta_data( '_itsoft_paper_fixture', 'license-email' );
$order->calculate_totals();
$order->set_status( 'processing' );
$order->set_date_paid( time() );
$order->save();
$state['order_id'] = $order->get_id();
update_option( 'itsoft_paper_email_fixture_state', $state, false );

$items  = $order->get_items( 'line_item' );
$item   = reset( $items );
$result = $plugin->orders()->manually_assign_item( $order->get_id(), $item->get_id(), 0, true );
$order  = wc_get_order( $order->get_id() );

echo wp_json_encode(
	array(
		'order_id'    => $order->get_id(),
		'url'         => $order->get_checkout_order_received_url(),
		'key'         => $key_value,
		'assigned'    => (int) $result['assigned'],
		'email_status' => $order ? $order->get_meta( '_itsoft_lf_key_email_status', true ) : '',
	),
	JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
);
