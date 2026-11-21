<?php
/** Remove disposable local Paper purchase-state orders. */

if ( false === strpos( home_url(), 'localhost' ) && false === strpos( home_url(), '127.0.0.1' ) ) {
	WP_CLI::error( 'Paper fixtures are allowed only on localhost.' );
}

$orders = wc_get_orders(
	array(
		'limit'      => -1,
		'meta_key'   => '_itsoft_paper_fixture',
		'meta_value' => 'purchase-state',
		'return'     => 'ids',
	)
);

foreach ( $orders as $order_id ) {
	$order = wc_get_order( $order_id );
	if ( $order ) {
		$order->delete( true );
	}
}

$coupon_ids = get_posts(
	array(
		'post_type'      => 'shop_coupon',
		'post_status'    => 'any',
		'posts_per_page' => -1,
		'fields'         => 'ids',
		'meta_key'       => '_itsoft_paper_fixture',
		'meta_value'     => 'purchase-state',
	)
);
foreach ( $coupon_ids as $coupon_id ) {
	$coupon = new WC_Coupon( $coupon_id );
	$coupon->delete( true );
}

WP_CLI::success( sprintf( 'Removed %d Paper purchase orders and %d coupons.', count( $orders ), count( $coupon_ids ) ) );
