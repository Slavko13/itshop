<?php
/** Render checkout and email templates with local data and without any network side effects. */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() || '1' !== getenv( 'ITSOFT_EXTERNAL_INTEGRATIONS_DISABLED' ) ) {
	exit( 1 );
}

$fixture = get_option( 'itsoft_paper_account_data_fixture' );
$order   = wc_get_order( (int) ( $fixture['order_ids'][0] ?? 0 ) );
if ( ! $order || 'paper-account-fixture' !== $order->get_created_via() ) {
	WP_CLI::error( 'An existing local Paper account fixture is required.' );
}

// Apply alternate statuses only to a fresh in-memory copy. The stored order is never saved.
remove_all_actions( 'woocommerce_before_thankyou' );
remove_all_actions( 'woocommerce_thankyou' );
remove_all_actions( 'woocommerce_thankyou_' . $order->get_payment_method() );

$result = array( 'fixtureUrl' => $order->get_checkout_order_received_url() );
foreach ( array( 'waiting' => 'pending', 'failed' => 'failed', 'paid' => 'completed' ) as $screen => $status ) {
	$preview = clone $order;
	$preview->set_status( $status );
	if ( 'paid' === $screen ) {
		$preview->update_meta_data( '_itsoft_lf_issue_status', 'issued' );
		$preview->update_meta_data( '_itsoft_lf_key_email_status', 'sent' );
	} else {
		$preview->set_date_paid( null );
	}
	$result[ $screen ] = wc_get_template_html( 'checkout/thankyou.php', array( 'order' => $preview ) );
}

$email_order = clone $order;
$email_order->set_billing_email( 'anna@example.com' );

$result['email'] = wc_get_template_html(
	'emails/customer-license-key.php',
	array(
		'order'         => $email_order,
		'license_rows'  => array( array( 'product_name' => 'Microsoft Office 2024 LTSC Professional Plus', 'key' => 'DEMO-OFFICE-2024' ) ),
		'paper_preview' => array( 'subject_product' => 'Office 2024', 'order_number' => '1042' ),
	),
	'',
	ITSOFT_LF_DIR . 'templates/'
);

echo wp_json_encode( $result, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
