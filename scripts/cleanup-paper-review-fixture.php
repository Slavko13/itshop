<?php
/** Remove only the isolated Paper review fixture from the local database. */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( 1 );
}

if ( 'local' !== wp_get_environment_type() ) {
	WP_CLI::error( 'The Paper review fixture is only allowed on a local environment.' );
}

$marker  = 'codex-paper-fixture@example.invalid';
$reviews = get_comments(
	[
		'status'       => 'all',
		'type'         => 'review',
		'author_email' => $marker,
		'number'       => 100,
	]
);
$products = [];

foreach ( $reviews as $review ) {
	$products[] = (int) $review->comment_post_ID;
	wp_delete_comment( $review->comment_ID, true );
}

foreach ( array_unique( $products ) as $product_id ) {
	WC_Comments::clear_transients( $product_id );
	wc_delete_product_transients( $product_id );
	clean_post_cache( $product_id );
}

WP_CLI::success( sprintf( 'Removed %d Paper review fixture comments.', count( $reviews ) ) );
