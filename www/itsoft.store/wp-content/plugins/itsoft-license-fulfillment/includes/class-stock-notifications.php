<?php

defined( 'ABSPATH' ) || exit;

final class ITSoft_LF_Stock_Notifications {
	public const FORM_FIELD = 'itsoft_stock_request';
	public const NONCE_FIELD = 'itsoft_stock_nonce';
	public const NONCE_ENDPOINT = 'itsoft_stock_nonce';
	private const DELIVERY_HOOK = 'itsoft_deliver_stock_notifications';
	private const DELIVERY_GROUP = 'itsoft-stock-notifications';
	private const LEASE_DURATION = 15 * MINUTE_IN_SECONDS;
	/** @var array{state: string, email: string, variant: int} */
	private static array $result = array( 'state' => 'base', 'email' => '', 'variant' => 0 );

	public static function register_hooks(): void {
		add_action( 'template_redirect', array( self::class, 'handle_request' ), 20 );
		add_action( 'wp_ajax_' . self::NONCE_ENDPOINT, array( self::class, 'refresh_nonce' ) );
		add_action( 'wp_ajax_nopriv_' . self::NONCE_ENDPOINT, array( self::class, 'refresh_nonce' ) );
		add_action( 'woocommerce_product_set_stock_status', array( self::class, 'stock_changed' ), 20, 3 );
		add_action( 'woocommerce_variation_set_stock_status', array( self::class, 'stock_changed' ), 20, 3 );
		add_action( self::DELIVERY_HOOK, array( self::class, 'deliver' ) );
		add_action( 'deleted_post', array( self::class, 'delete_product_requests' ), 10, 2 );
	}

	public static function result(): array {
		return self::$result;
	}

	public static function nonce_action( int $product_id ): string {
		return self::FORM_FIELD . '_' . $product_id;
	}

	/** @return array<int, WC_Product_Variation> */
	public static function unavailable_variants( WC_Product $product ): array {
		if ( ! $product->is_type( 'variable' ) ) {
			return array();
		}
		$variants = array();
		foreach ( $product->get_children() as $id ) {
			$variation = wc_get_product( $id );
			if ( $variation instanceof WC_Product_Variation && self::can_subscribe( $variation ) ) {
				$variants[ $id ] = $variation;
			}
		}
		return $variants;
	}

	public static function can_subscribe( WC_Product $product ): bool {
		return ( $product->is_type( 'simple' ) || $product->is_type( 'variation' ) )
			&& self::is_public( $product )
			&& $product->is_purchasable()
			&& 'outofstock' === $product->get_stock_status()
			&& ! $product->is_in_stock();
	}

	public static function refresh_nonce(): void {
		nocache_headers();
		$id = absint( self::posted( 'product_id' ) );
		$product = $id && function_exists( 'wc_get_product' ) ? wc_get_product( $id ) : false;
		if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! $product || $product->is_type( 'variation' ) || ! self::is_public( $product ) ) {
			wp_send_json_error( null, 400 );
		}
		wp_send_json_success( array( 'nonce' => wp_create_nonce( self::nonce_action( $id ) ) ) );
	}

	public static function handle_request(): void {
		if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! isset( $_POST[ self::FORM_FIELD ] ) || ! function_exists( 'is_product' ) || ! is_product() ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Verified below.
			return;
		}
		nocache_headers();
		$product_id = get_queried_object_id();
		$email = trim( self::posted( 'stock_notify_email' ) );
		$variant_id = absint( self::posted( 'stock_notify_variation' ) );
		self::$result = array( 'state' => 'failure', 'email' => substr( sanitize_text_field( $email ), 0, 254 ), 'variant' => $variant_id );
		if ( 'cross-site' === ( $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '' )
			|| ! wp_verify_nonce( self::posted( self::NONCE_FIELD ), self::nonce_action( $product_id ) ) ) {
			return;
		}
		if ( strlen( $email ) > 254 || ! is_email( $email ) ) {
			self::$result['state'] = 'invalid';
			return;
		}
		$product = wc_get_product( $product_id );
		$target = $variant_id ? wc_get_product( $variant_id ) : $product;
		if ( ! $product || ! $target || ! self::is_public( $product ) || ! self::can_subscribe( $target )
			|| ( $variant_id && ( ! $product->is_type( 'variable' ) || ! $target->is_type( 'variation' ) || $target->get_parent_id() !== $product_id ) ) ) {
			return;
		}
		if ( ! self::allow_registration( $email ) || ! self::save_request( $target->get_id(), $email ) ) {
			return;
		}
		self::$result['state'] = 'success';
		// A concurrent stock update may have happened after validation, before insertion.
		$current = wc_get_product( $target->get_id() );
		if ( $current && self::can_send( $current ) ) {
			self::schedule( $current->get_id() );
		}
	}

	private static function save_request( int $id, string $email ): bool {
		global $wpdb;
		$table = self::table();
		$previous_errors = $wpdb->suppress_errors( true );
		try {
			return false !== $wpdb->query( $wpdb->prepare( "INSERT INTO {$table} (product_id, email, email_key) VALUES (%d, %s, %s) ON DUPLICATE KEY UPDATE id = id", $id, $email, hash( 'sha256', strtolower( $email ) ) ) );
		} finally {
			$wpdb->suppress_errors( $previous_errors );
		}
	}

	private static function allow_registration( string $email ): bool {
		// Caddy's IP can be the same for all shoppers. Limit by recipient, not proxy address.
		$visitor = is_user_logged_in() ? 'user:' . get_current_user_id() : 'email:' . strtolower( $email );
		$slot = (int) floor( time() / ( 10 * MINUTE_IN_SECONDS ) );
		$key = 'itsoft_stock_limit_' . hash_hmac( 'sha256', $slot . ':' . $visitor, wp_salt( 'nonce' ) );
		$count = (int) get_transient( $key );
		if ( $count >= 30 ) {
			return false;
		}
		set_transient( $key, $count + 1, 10 * MINUTE_IN_SECONDS );
		return true;
	}

	public static function stock_changed( int $id, string $status, WC_Product $product ): void {
		if ( 'instock' !== $status ) {
			return;
		}
		self::enqueue_if_pending( $id );
		if ( $product->is_type( 'variable' ) && $product->managing_stock() ) {
			foreach ( $product->get_children() as $child_id ) {
				$child = wc_get_product( $child_id );
				if ( $child && $child->get_stock_managed_by_id() === $id ) {
					self::enqueue_if_pending( $child_id );
				}
			}
		}
	}

	private static function enqueue_if_pending( int $id ): void {
		global $wpdb;
		$table = self::table();
		if ( $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$table} WHERE product_id = %d LIMIT 1", $id ) ) ) {
			self::schedule( $id );
		}
	}

	private static function schedule( int $id, int $at = 0 ): void {
		// A distinct scheduled time permits a retry while the current job is running.
		$args = array( $id, $at );
		if ( function_exists( 'as_schedule_single_action' ) && did_action( 'action_scheduler_init' ) ) {
			if ( as_schedule_single_action( $at ?: time(), self::DELIVERY_HOOK, $args, self::DELIVERY_GROUP, true )
				|| as_has_scheduled_action( self::DELIVERY_HOOK, $args, self::DELIVERY_GROUP ) ) {
				return;
			}
		}
		if ( ! wp_next_scheduled( self::DELIVERY_HOOK, $args ) ) {
			wp_schedule_single_event( $at ?: time(), self::DELIVERY_HOOK, $args );
		}
	}

	public static function deliver( int $id ): void {
		global $wpdb;
		$product = function_exists( 'wc_get_product' ) ? wc_get_product( $id ) : false;
		if ( ! $product || ! self::can_send( $product ) ) {
			return;
		}

		$table = self::table();
		$now = time();
		$rows = $wpdb->get_results( $wpdb->prepare( "SELECT id, email, attempts FROM {$table} WHERE product_id = %d AND next_attempt <= %d AND lease_until <= %d ORDER BY id LIMIT 30", $id, $now, $now ) );
		if ( $rows ) {
			$lease = $now + self::LEASE_DURATION;
			self::schedule( $id, $lease + 1 );
			foreach ( $rows as $row ) {
				if ( 1 !== $wpdb->query( $wpdb->prepare( "UPDATE {$table} SET lease_until = %d, attempts = attempts + 1 WHERE id = %d AND next_attempt <= %d AND lease_until <= %d", $lease, $row->id, time(), time() ) ) ) {
					continue;
				}
				try {
					$sent = self::send( $product, $row->email );
				} catch ( Throwable $error ) {
					$sent = false;
				}
				$where = array( 'id' => (int) $row->id, 'lease_until' => $lease );
				if ( $sent ) {
					$wpdb->delete( $table, $where, array( '%d', '%d' ) );
				} else {
					$retry = time() + min( DAY_IN_SECONDS, 5 * MINUTE_IN_SECONDS * ( 2 ** min( 9, (int) $row->attempts ) ) );
					$wpdb->update( $table, array( 'next_attempt' => $retry, 'lease_until' => 0 ), $where, array( '%d', '%d' ), array( '%d', '%d' ) );
				}
			}
		}
		$due = $wpdb->get_var( $wpdb->prepare( "SELECT MIN(GREATEST(next_attempt, lease_until)) FROM {$table} WHERE product_id = %d", $id ) );
		if ( null !== $due ) {
			self::schedule( $id, max( time() + 1, (int) $due ) );
		}
	}

	private static function send( WC_Product $product, string $email ): bool {
		$subject = __( 'Товар снова в наличии в магазине Айтисофт', 'itsoft-license-fulfillment' );
		$message = sprintf(
			/* translators: 1: product name, 2: product URL. */
			__( "Товар «%1\$s» снова в наличии.\n\nСтраница товара: %2\$s", 'itsoft-license-fulfillment' ),
			wp_strip_all_tags( $product->get_name() ),
			esc_url_raw( $product->get_permalink() )
		);
		return wp_mail( $email, $subject, $message );
	}

	private static function can_send( WC_Product $product ): bool {
		if ( ! self::is_public( $product ) || ! $product->is_purchasable() || ! $product->is_in_stock() ) {
			return false;
		}
		$owner_id = $product->get_stock_managed_by_id();
		$stock = $owner_id === $product->get_id() ? $product : wc_get_product( $owner_id );
		return $stock && 'instock' === $stock->get_stock_status( 'edit' );
	}

	private static function is_public( WC_Product $product ): bool {
		$id = $product->get_parent_id() ?: $product->get_id();
		return 'publish' === $product->get_status() && 'publish' === get_post_status( $id ) && '' === get_post_field( 'post_password', $id );
	}

	public static function delete_product_requests( int $id, WP_Post $post ): void {
		if ( in_array( $post->post_type, array( 'product', 'product_variation' ), true ) ) {
			global $wpdb;
			$wpdb->delete( self::table(), array( 'product_id' => $id ), array( '%d' ) );
		}
	}

	private static function posted( string $field ): string {
		$value = $_POST[ $field ] ?? ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing -- The handler verifies the nonce before using submitted values.
		return is_string( $value ) ? wp_unslash( $value ) : '';
	}

	private static function table(): string {
		global $wpdb;
		return $wpdb->prefix . 'itsoft_stock_requests';
	}
}
