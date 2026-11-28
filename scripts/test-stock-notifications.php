<?php
/** Local fixture and queue checks. Run through test-stock-notifications.mjs. */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) {
	exit( 1 );
}

$mode = $args[0] ?? '';
$marker = $args[1] ?? '';
if ( ! preg_match( '/^stockqa-[a-f0-9]{12}$/D', $marker ) ) {
	WP_CLI::error( 'Use a unique stock test marker.' );
}

function itsoft_stock_qa_assert( bool $condition, string $message ): void {
	if ( ! $condition ) {
		WP_CLI::error( $message );
	}
}

function itsoft_stock_qa_configure( WC_Product $product, string $slug ): void {
	$product->set_name( $slug );
	$product->set_slug( $slug );
	$product->set_catalog_visibility( 'hidden' );
	$product->set_status( 'publish' );
	$product->set_virtual( true );
	$product->update_meta_data( '_yoast_wpseo_meta-robots-noindex', '1' );
}

function itsoft_stock_qa_unschedule( array $ids ): void {
	$hook = 'itsoft_deliver_stock_notifications';
	$group = 'itsoft-stock-notifications';
	$actions = as_get_scheduled_actions( array( 'hook' => $hook, 'group' => $group, 'status' => 'pending', 'per_page' => -1 ) );
	foreach ( $actions as $action ) {
		$arguments = $action->get_args();
		if ( in_array( (int) $arguments[0], $ids, true ) ) {
			as_unschedule_all_actions( $hook, $arguments, $group );
		}
	}
}

global $wpdb;
$table = $wpdb->prefix . 'itsoft_stock_requests';

if ( 'setup' === $mode ) {
	$simple = new WC_Product_Simple();
	itsoft_stock_qa_configure( $simple, $marker . '-simple' );
	$simple->set_regular_price( '10' );
	$simple->set_stock_status( 'outofstock' );
	$simple->save();

	$parent = new WC_Product_Variable();
	itsoft_stock_qa_configure( $parent, $marker . '-variable' );
	$type = new WC_Product_Attribute();
	$type->set_name( 'Key mode' );
	$type->set_options( array( 'Available', 'Unavailable', 'Without price' ) );
	$type->set_visible( true );
	$type->set_variation( true );
	$parent->set_attributes( array( $type ) );
	$parent->save();
	$variants = array();
	foreach ( array( 'Available', 'Unavailable', 'Without price' ) as $label ) {
		$variation = new WC_Product_Variation();
		$variation->set_parent_id( $parent->get_id() );
		$variation->set_status( 'publish' );
		$variation->set_virtual( true );
		$variation->set_attributes( array( 'key-mode' => $label ) );
		if ( 'Without price' !== $label ) {
			$variation->set_regular_price( '12' );
		}
		$variation->set_stock_status( 'Available' === $label ? 'instock' : 'outofstock' );
		$variants[] = $variation->save();
	}
	WC_Product_Variable::sync( $parent );
	WP_CLI::line( wp_json_encode( array( 'simple' => $simple->get_id(), 'simpleUrl' => $simple->get_permalink(), 'parent' => $parent->get_id(), 'parentUrl' => $parent->get_permalink(), 'available' => $variants[0], 'missing' => $variants[1], 'withoutPrice' => $variants[2] ) ) );
	return;
}

$simple = get_page_by_path( $marker . '-simple', OBJECT, 'product' );
$variable = get_page_by_path( $marker . '-variable', OBJECT, 'product' );
$product_ids = array();
if ( $simple ) {
	$product_ids[] = $simple->ID;
}
if ( $variable ) {
	$product_ids = array_merge( $product_ids, array( $variable->ID ), wc_get_product( $variable->ID )->get_children() );
}

if ( 'cleanup' === $mode ) {
	itsoft_stock_qa_unschedule( $product_ids );
	foreach ( array_reverse( $product_ids ) as $id ) {
		// IDs are resolved only from the marker's uniquely named fixtures.
		wp_delete_post( $id, true );
	}
	return;
}

itsoft_stock_qa_assert( 'deliver' === $mode && $simple && $variable, 'Fixtures missing.' );
$simple_id = $simple->ID;
$variation_id = absint( $args[2] ?? 0 );
$sibling_id = absint( $args[3] ?? 0 );
$delivery_hook = 'itsoft_deliver_stock_notifications';
$delivery_group = 'itsoft-stock-notifications';
itsoft_stock_qa_assert( in_array( $variation_id, $product_ids, true ) && in_array( $sibling_id, $product_ids, true ), 'Wrong variant fixture IDs.' );

$find = static function ( int $id ) use ( $wpdb, $table ): array {
	return (array) $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$table} WHERE product_id = %d", $id ) );
};
itsoft_stock_qa_assert( 1 === count( $find( $simple_id ) ) && 1 === count( $find( $variation_id ) ) && ! $find( $sibling_id ), 'Registration, deduplication or variation target failed.' );

// Run the real handler with a controlled insert failure before any stock changes.
query_posts( array( 'post_type' => 'product', 'p' => $simple_id ) );
$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = array(
	'itsoft_stock_request' => '1',
	'itsoft_stock_nonce'   => wp_create_nonce( ITSoft_LF_Stock_Notifications::nonce_action( $simple_id ) ),
	'stock_notify_email'   => $marker . '-failure@example.test',
);
$fail_insert = static function ( string $sql ) use ( $table ): string {
	return str_starts_with( $sql, "INSERT INTO {$table} (product_id" ) ? 'SELECT itsoft_deliberately_missing_test_column' : $sql;
};
add_filter( 'query', $fail_insert );
ITSoft_LF_Stock_Notifications::handle_request();
remove_filter( 'query', $fail_insert );
wp_reset_query();
itsoft_stock_qa_assert( 'failure' === ITSoft_LF_Stock_Notifications::result()['state'] && 1 === count( $find( $simple_id ) ), 'Failed insert incorrectly succeeded.' );

// Delay automatic jobs before stock transitions so the test controls the mail attempts.
$delay = time() + DAY_IN_SECONDS;
foreach ( array( $simple_id, $variation_id ) as $id ) {
	$wpdb->update( $table, array( 'next_attempt' => $delay ), array( 'product_id' => $id ), array( '%d' ), array( '%d' ) );
}
wc_update_product_stock_status( $sibling_id, 'outofstock' );
wc_update_product_stock_status( $sibling_id, 'instock' );
itsoft_stock_qa_assert( ! as_has_scheduled_action( $delivery_hook, array( $sibling_id, 0 ), $delivery_group ), 'Sibling restock incorrectly scheduled delivery.' );
wc_update_product_stock_status( $simple_id, 'instock' );
wc_update_product_stock_status( $variation_id, 'instock' );
foreach ( array( $simple_id, $variation_id ) as $id ) {
	$queued = as_has_scheduled_action( $delivery_hook, array( $id, 0 ), $delivery_group ) || as_has_scheduled_action( $delivery_hook, array( $id, $delay ), $delivery_group );
	itsoft_stock_qa_assert( $queued, 'WooCommerce restock did not enqueue the requested product.' );
}
itsoft_stock_qa_unschedule( array( $simple_id, $variation_id ) );

$failed_message = null;
$simulate_failure = static function ( $sent, array $message ) use ( $marker, &$failed_message ) {
	if ( $marker . '@example.test' === $message['to'] ) {
		$failed_message = $message;
		return false;
	}
	return $sent;
};
$wpdb->update( $table, array( 'next_attempt' => 0 ), array( 'product_id' => $simple_id ), array( '%d' ), array( '%d' ) );
add_filter( 'pre_wp_mail', $simulate_failure, 10, 2 );
do_action( $delivery_hook, $simple_id );
remove_filter( 'pre_wp_mail', $simulate_failure, 10 );
$retry = $find( $simple_id )[0] ?? null;
itsoft_stock_qa_assert( $failed_message && $retry && 1 === (int) $retry->attempts && (int) $retry->next_attempt > time() && 0 === (int) $retry->lease_until, 'Failed mail did not remain pending for retry.' );
itsoft_stock_qa_assert( as_has_scheduled_action( $delivery_hook, array( $simple_id, (int) $retry->next_attempt ), $delivery_group ), 'No retry job is scheduled.' );

// Pin the one real test email to the local transport independently of plugin settings.
$use_mailpit = static function ( $mailer ): void {
	$mailer->isSMTP();
	$mailer->Host = 'mailpit';
	$mailer->Port = 1025;
	$mailer->SMTPAuth = false;
	$mailer->SMTPSecure = '';
	$mailer->SMTPAutoTLS = false;
};
add_action( 'phpmailer_init', $use_mailpit, PHP_INT_MAX );
$wpdb->update( $table, array( 'next_attempt' => 0 ), array( 'product_id' => $simple_id ), array( '%d' ), array( '%d' ) );
do_action( $delivery_hook, $simple_id );
do_action( $delivery_hook, $simple_id );
remove_action( 'phpmailer_init', $use_mailpit, PHP_INT_MAX );
itsoft_stock_qa_assert( ! $find( $simple_id ), 'Accepted mail was not removed from the queue.' );

$variant_messages = array();
$capture_variant = static function ( $sent, array $message ) use ( $marker, &$variant_messages ) {
	if ( $marker . '-variant@example.test' === $message['to'] ) {
		$variant_messages[] = $message;
		return true;
	}
	return $sent;
};
$wpdb->update( $table, array( 'next_attempt' => 0 ), array( 'product_id' => $variation_id ), array( '%d' ), array( '%d' ) );
add_filter( 'pre_wp_mail', $capture_variant, 10, 2 );
do_action( $delivery_hook, $variation_id );
do_action( $delivery_hook, $variation_id );
remove_filter( 'pre_wp_mail', $capture_variant, 10 );
itsoft_stock_qa_assert( 1 === count( $variant_messages ) && ! $find( $variation_id ), 'Variant delivery or duplicate protection failed.' );
itsoft_stock_qa_assert( str_contains( $variant_messages[0]['message'], $variable->post_name ) && str_contains( $variant_messages[0]['message'], 'attribute_key-mode' ), 'Email lacks the selected variant link.' );

$shared_stock = wc_get_product( $variable->ID );
$shared_stock->set_manage_stock( true );
$shared_stock->set_stock_quantity( 0 );
$shared_stock->set_stock_status( 'outofstock' );
$shared_stock->save();
$shared_variant = wc_get_product( $variation_id );
itsoft_stock_qa_assert( $shared_variant->get_stock_managed_by_id() === $variable->ID && ITSoft_LF_Stock_Notifications::can_subscribe( $shared_variant ), 'A variant must support its parent-managed stock.' );
query_posts( array( 'post_type' => 'product', 'p' => $variable->ID ) );
$_POST = array(
	'itsoft_stock_request'   => '1',
	'itsoft_stock_nonce'     => wp_create_nonce( ITSoft_LF_Stock_Notifications::nonce_action( $variable->ID ) ),
	'stock_notify_email'     => $marker . '-variant@example.test',
	'stock_notify_variation' => (string) $variation_id,
);
ITSoft_LF_Stock_Notifications::handle_request();
wp_reset_query();
itsoft_stock_qa_assert( 'success' === ITSoft_LF_Stock_Notifications::result()['state'] && 1 === count( $find( $variation_id ) ), 'Shared-stock signup did not store the variant ID.' );
$wpdb->update( $table, array( 'next_attempt' => $delay ), array( 'product_id' => $variation_id ), array( '%d' ), array( '%d' ) );
wc_update_product_stock( $variable->ID, 10, 'set' );
itsoft_stock_qa_assert( as_has_scheduled_action( $delivery_hook, array( $variation_id, 0 ), $delivery_group ) || as_has_scheduled_action( $delivery_hook, array( $variation_id, $delay ), $delivery_group ), 'Parent restock did not enqueue shared-stock variant.' );
itsoft_stock_qa_unschedule( array( $variation_id ) );
$wpdb->update( $table, array( 'next_attempt' => 0 ), array( 'product_id' => $variation_id ), array( '%d' ), array( '%d' ) );
add_filter( 'pre_wp_mail', $capture_variant, 10, 2 );
do_action( $delivery_hook, $variation_id );
remove_filter( 'pre_wp_mail', $capture_variant, 10 );
itsoft_stock_qa_assert( 2 === count( $variant_messages ) && ! $find( $variation_id ), 'Shared-stock variant did not deliver exactly once after the new signup.' );
WP_CLI::success( 'Rows deduplicate, failed writes and mail retries behave correctly, and variant delivery targets the selected product.' );
