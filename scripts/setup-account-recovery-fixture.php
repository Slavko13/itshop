<?php
/**
 * Create a disposable local customer with a valid password reset link.
 *
 * Run with: wp eval-file /workspace/scripts/setup-account-recovery-fixture.php --allow-root
 */

if ( 'local' !== wp_get_environment_type() || ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) ) {
	WP_CLI::error( 'Account recovery fixtures are allowed only on localhost.' );
}

if ( ! function_exists( 'wc_lostpassword_url' ) ) {
	WP_CLI::error( 'WooCommerce is unavailable.' );
}

$fixture_users = get_users(
	array(
		'meta_key'   => '_itsoft_paper_fixture',
		'meta_value' => 'account-recovery',
		'fields'     => 'ids',
	)
);

if ( $fixture_users ) {
	require_once ABSPATH . 'wp-admin/includes/user.php';
	foreach ( $fixture_users as $fixture_user_id ) {
		wp_delete_user( (int) $fixture_user_id );
	}
}

$suffix   = strtolower( wp_generate_password( 8, false, false ) );
$username = 'paper_recovery_' . $suffix;
$email    = $username . '@example.test';
$password = wp_generate_password( 24, true, true );
$user_id  = wp_create_user( $username, $password, $email );

if ( is_wp_error( $user_id ) ) {
	WP_CLI::error( $user_id->get_error_message() );
}

$user_id = (int) $user_id;
$user    = get_user_by( 'id', $user_id );
update_user_meta( $user_id, '_itsoft_paper_fixture', 'account-recovery' );
update_user_meta( $user_id, 'first_name', 'Paper' );
update_user_meta( $user_id, 'last_name', 'Recovery' );

$reset_key = get_password_reset_key( $user );
if ( is_wp_error( $reset_key ) ) {
	WP_CLI::error( $reset_key->get_error_message() );
}

$reset_url = add_query_arg(
	array(
		'key'    => $reset_key,
		'id'     => $user_id,
		'action' => 'rp',
	),
	wc_lostpassword_url()
);

echo wp_json_encode(
	array(
		'user_id'   => $user_id,
		'username'  => $username,
		'reset_url' => $reset_url,
	),
	JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
);
