<?php
/** Customer registration through the WooCommerce My Account form. */

defined( 'ABSPATH' ) || exit;

/**
 * Allow a chosen password for the native account registration POST. The saved
 * WooCommerce option still applies to checkout and other account creation.
 */
add_filter(
	'pre_option_woocommerce_registration_generate_password',
	static function ( $value ) {
		if ( ! isset( $_POST['register'], $_POST['email'] ) ) {
			return $value;
		}

		$nonce = $_POST['woocommerce-register-nonce'] ?? $_POST['_wpnonce'] ?? '';
		return is_string( $nonce ) && wp_verify_nonce( wp_unslash( $nonce ), 'woocommerce-register' )
			? 'no'
			: $value;
	}
);

// This WooCommerce hook runs after verification of the account form nonce.
add_filter(
	'woocommerce_process_registration_errors',
	static function ( $errors, $username, $password ) {
		if ( ! is_string( $password ) || empty( trim( $password ) ) ) {
			$errors->add( 'itsoft_registration_password', __( 'Введите пароль для регистрации.', 'itsoft' ) );
		} elseif ( strlen( $password ) > 4096 ) {
			$errors->add( 'itsoft_registration_password', __( 'Пароль слишком длинный.', 'itsoft' ) );
		}

		if ( '1' !== ( $_POST['itsoft_registration_consent'] ?? '' ) ) {
			$errors->add( 'itsoft_registration_consent', __( 'Подтвердите согласие с условиями обработки данных.', 'itsoft' ) );
		}

		return $errors;
	},
	10,
	3
);
