<?php
/** Remove disposable local account recovery users. */

if ( 'local' !== wp_get_environment_type() || ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) ) {
	WP_CLI::error( 'Account recovery fixtures are allowed only on localhost.' );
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

WP_CLI::success( sprintf( 'Removed %d account recovery fixture user(s).', count( $fixture_users ) ) );
