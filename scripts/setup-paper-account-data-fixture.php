<?php
/**
 * Create disposable local account/order/license fixtures for Paper QA.
 * Run with: wp eval-file /workspace/scripts/setup-paper-account-data-fixture.php --allow-root
 */

if ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) {
	WP_CLI::error( 'Paper account fixtures are allowed only on localhost.' );
}

if ( ! function_exists( 'wc_create_order' ) || ! class_exists( 'ITSoft_LF_Plugin' ) ) {
	WP_CLI::error( 'WooCommerce or license fulfillment is unavailable.' );
}

$state_option = 'itsoft_paper_account_data_fixture';
if ( get_option( $state_option ) ) {
	WP_CLI::error( 'The account fixture already exists. Run cleanup-paper-account-data-fixture.php first.' );
}

$product = wc_get_product( 362 );
if ( ! $product ) {
	$products = wc_get_products( array( 'limit' => 1, 'status' => 'publish' ) );
	$product  = $products ? reset( $products ) : false;
}
if ( ! $product ) {
	WP_CLI::error( 'No published product is available for the fixture.' );
}

require_once ABSPATH . 'wp-admin/includes/user.php';

foreach ( array( 'itsoft-paper-account-owner', 'itsoft-paper-account-empty', 'itsoft-paper-account-foreign' ) as $fixture_login ) {
	if ( username_exists( $fixture_login ) ) {
		WP_CLI::error( sprintf( 'Fixture user %s already exists. Remove it or restore the fixture state before retrying.', $fixture_login ) );
	}
}

$create_fixture_user = static function ( string $login, string $email, string $password ): array {
	$existing = (int) username_exists( $login );
	if ( $existing > 0 ) {
		throw new RuntimeException( sprintf( 'Fixture user %s already exists.', $login ) );
	}
	$user_id = wp_insert_user(
		array(
			'user_login' => $login,
			'user_pass'  => $password,
			'user_email' => $email,
			'role'       => 'customer',
		)
	);
	if ( is_wp_error( $user_id ) ) {
		throw new RuntimeException( $user_id->get_error_message() );
	}
	return array( 'id' => (int) $user_id, 'created' => true );
};

try {
	$created_fixture_user_ids = array();
	$owner_user   = $create_fixture_user( 'itsoft-paper-account-owner', 'itsoft-paper-account-owner@example.test', 'PaperAccountOwner-2026!' );
	$created_fixture_user_ids[] = (int) $owner_user['id'];
	$empty_user   = $create_fixture_user( 'itsoft-paper-account-empty', 'itsoft-paper-account-empty@example.test', 'PaperAccountEmpty-2026!' );
	$created_fixture_user_ids[] = (int) $empty_user['id'];
	$foreign_user = $create_fixture_user( 'itsoft-paper-account-foreign', 'itsoft-paper-account-foreign@example.test', 'PaperAccountForeign-2026!' );
	$created_fixture_user_ids[] = (int) $foreign_user['id'];
} catch ( Throwable $exception ) {
	foreach ( $created_fixture_user_ids ?? array() as $created_user_id ) {
		wp_delete_user( $created_user_id );
	}
	WP_CLI::error( 'Unable to create fixture users: ' . $exception->getMessage() );
}

$repository       = ITSoft_LF_Plugin::instance()->repository();
$order_service    = ITSoft_LF_Plugin::instance()->orders();
$product_id       = (int) $product->get_id();
$original_mapping = $repository->get_product_mapping( $product_id );
$state            = array(
	'product_id'       => $product_id,
	'original_mapping' => $original_mapping ? (array) $original_mapping : null,
	'pool_id'          => 0,
	'order_ids'        => array(),
	'user_ids'         => array(
		'owner'   => $owner_user,
		'empty'   => $empty_user,
		'foreign' => $foreign_user,
	),
);
update_option( $state_option, $state, false );

/* No fixture setup should send a real customer or inventory e-mail. */
add_filter( 'pre_wp_mail', static fn() => true );

try {
	$pool_id          = $repository->create_pool( 'Paper account fixture ' . wp_generate_uuid4(), 0 );
	$state['pool_id'] = $pool_id;
	update_option( $state_option, $state, false );

	$result = $repository->import_individual_keys(
		$pool_id,
		array(
			'PAPER-ACCOUNT-OWNER-2026-00001',
			'PAPER-ACCOUNT-FOREIGN-2026-0002',
		),
		0
	);
	if ( 2 !== (int) $result['added'] ) {
		throw new RuntimeException( 'Fixture license keys were not imported.' );
	}
	$repository->set_product_mapping( $product_id, $pool_id, 'manual', 0 );

	$create_order = static function ( int $owner_id, string $email, string $status ) use ( $product, &$state, $state_option ): WC_Order {
		$order = wc_create_order( array( 'customer_id' => $owner_id ) );
		$order->add_product( $product, 1 );
		$order->set_address(
			array(
				'first_name' => 'Paper',
				'last_name'  => 'Account QA',
				'email'      => $email,
				'phone'      => '+79990000000',
			),
			'billing'
		);
		$order->set_created_via( 'paper-account-fixture' );
		$order->update_meta_data( '_itsoft_paper_fixture', 'account-data' );
		$order->calculate_totals();
		$order->set_status( $status );
		$order->save();
		$state['order_ids'][] = (int) $order->get_id();
		update_option( $state_option, $state, false );
		return $order;
	};

	$owner = get_userdata( (int) $owner_user['id'] );
	$issued_order = $create_order( (int) $owner_user['id'], (string) $owner->user_email, 'completed' );
	$issued_item  = array_key_first( $issued_order->get_items() );
	$order_service->manually_assign_item( $issued_order->get_id(), (int) $issued_item, 0, false );
	$issued_assignment = $repository->get_assignments_for_item( (int) $issued_item );

	$pending_order = $create_order( (int) $owner_user['id'], (string) $owner->user_email, 'processing' );

	$foreign = get_userdata( (int) $foreign_user['id'] );
	$foreign_order = $create_order( (int) $foreign_user['id'], (string) $foreign->user_email, 'completed' );
	$foreign_item  = array_key_first( $foreign_order->get_items() );
	$order_service->manually_assign_item( $foreign_order->get_id(), (int) $foreign_item, 0, false );
	$foreign_assignment = $repository->get_assignments_for_item( (int) $foreign_item );

	echo wp_json_encode(
		array(
			'issued_order_id'  => $issued_order->get_id(),
			'pending_order_id' => $pending_order->get_id(),
			'foreign_order_id' => $foreign_order->get_id(),
			'issued_assignment_id'  => $issued_assignment ? (int) reset( $issued_assignment )->id : 0,
			'foreign_assignment_id' => $foreign_assignment ? (int) reset( $foreign_assignment )->id : 0,
			'empty_user'       => 'itsoft-paper-account-empty',
			'owner_user'       => 'itsoft-paper-account-owner',
			'license_value'    => 'PAPER-ACCOUNT-OWNER-2026-00001',
			'auth_cookie_name' => LOGGED_IN_COOKIE,
			'owner_auth_cookie' => wp_generate_auth_cookie( (int) $owner_user['id'], time() + HOUR_IN_SECONDS, 'logged_in' ),
			'empty_auth_cookie' => wp_generate_auth_cookie( (int) $empty_user['id'], time() + HOUR_IN_SECONDS, 'logged_in' ),
		),
		JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
	);
} catch ( Throwable $exception ) {
	WP_CLI::error( 'Fixture setup stopped safely; run cleanup before retrying. ' . $exception->getMessage() );
}
