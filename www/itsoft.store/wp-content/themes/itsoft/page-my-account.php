<?php
/**
 * Customer account page.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

get_header();

$is_logged_in = is_user_logged_in();
$is_lost_password_endpoint = function_exists( 'is_wc_endpoint_url' ) && is_wc_endpoint_url( 'lost-password' );
$is_password_reset_success = ! empty( $_GET['password-reset'] ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
$is_recovery               = $is_lost_password_endpoint || $is_password_reset_success;
$recovery_state            = '';
$is_licenses  = isset( $GLOBALS['wp']->query_vars ) && array_key_exists( 'licenses', $GLOBALS['wp']->query_vars );
$account_section = $is_recovery ? 'recovery' : 'dashboard';
$page_title   = $is_logged_in ? 'Личный кабинет' : 'Вход и регистрация';
$page_lead    = $is_logged_in
	? 'Заказы, лицензионные ключи и личные данные собраны в одном месте.'
	: 'Войдите, чтобы видеть свои заказы и ключи, или создайте новый аккаунт.';

if ( $is_recovery ) {
	$recovery_state = 'request';

	if ( $is_password_reset_success ) {
		$recovery_state = 'success';
	} elseif ( ! empty( $_GET['reset-link-sent'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$recovery_state = 'sent';
	} elseif ( ! empty( $_GET['show-reset-form'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$recovery_state = 'invalid';
		$cookie_name    = 'wp-resetpass-' . COOKIEHASH;
		$cookie_value   = isset( $_COOKIE[ $cookie_name ] ) ? wp_unslash( $_COOKIE[ $cookie_name ] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized

		if ( $cookie_value && false !== strpos( $cookie_value, ':' ) ) {
			list( $reset_user_id, $reset_key ) = array_map( 'wc_clean', explode( ':', $cookie_value, 2 ) );
			$reset_userdata = get_userdata( absint( $reset_user_id ) );
			$reset_user     = $reset_userdata ? check_password_reset_key( $reset_key, $reset_userdata->user_login ) : false;

			if ( $reset_user instanceof WP_User ) {
				$recovery_state = 'new-password';
			}
		}
	}

	$recovery_titles = array(
		'request'      => 'Восстановление доступа',
		'sent'         => 'Проверьте почту',
		'new-password' => 'Новый пароль',
		'success'      => 'Пароль обновлён',
		'invalid'      => 'Ссылка недействительна',
	);
	$page_title = $recovery_titles[ $recovery_state ];
	$page_lead  = '';
}

if ( ! $is_recovery && $is_logged_in && function_exists( 'is_wc_endpoint_url' ) ) {
	if ( is_wc_endpoint_url( 'orders' ) ) {
		$account_section = 'orders';
		$page_title      = 'Мои покупки';
	} elseif ( is_wc_endpoint_url( 'view-order' ) ) {
		$account_section = 'order';
		$page_title      = 'Детали заказа';
	} elseif ( is_wc_endpoint_url( 'licenses' ) || $is_licenses ) {
		$account_section = 'licenses';
		$page_title      = 'Мои покупки';
	} elseif ( is_wc_endpoint_url( 'edit-account' ) ) {
		$account_section = 'profile';
		$page_title      = 'Личные данные';
	}
}
?>

<main class="account-page<?php echo $is_logged_in ? ' account-page--customer' : ' account-page--guest'; ?><?php echo $is_recovery ? ' account-page--recovery account-page--recovery-' . esc_attr( $recovery_state ) : ''; ?> account-page--<?php echo esc_attr( $account_section ); ?>">
	<div class="grid-container">
		<nav class="breadcrumbs account-page__breadcrumbs" aria-label="Хлебные крошки">
			<?php if ( in_array( $account_section, array( 'orders', 'licenses' ), true ) ) : ?>
				<a href="<?php echo esc_url( wc_get_account_endpoint_url( 'dashboard' ) ); ?>">Личный кабинет</a>
			<?php else : ?>
				<a href="<?php echo esc_url( home_url( '/' ) ); ?>">Главная</a>
			<?php endif; ?>
			<span aria-hidden="true">/</span>
			<?php if ( 'profile' === $account_section ) : ?>
				<a class="account-page__breadcrumb-account" href="<?php echo esc_url( wc_get_account_endpoint_url( 'dashboard' ) ); ?>">Личный кабинет</a>
				<span class="account-page__breadcrumb-account" aria-hidden="true">/</span>
			<?php endif; ?>
			<span class="account-page__breadcrumb-current" aria-current="page"><?php echo esc_html( 'profile' === $account_section ? 'Профиль' : $page_title ); ?></span>
		</nav>

		<header class="account-page__header">
			<h1 class="account-page__title"><?php echo esc_html( $page_title ); ?></h1>
			<?php if ( $page_lead ) : ?><p class="account-page__lead"><?php echo esc_html( $page_lead ); ?></p><?php endif; ?>
		</header>

		<div class="account-page__content">
			<?php if ( 'success' === $recovery_state ) : ?>
				<?php wc_get_template( 'myaccount/password-reset-success.php' ); ?>
			<?php elseif ( 'invalid' === $recovery_state ) : ?>
				<?php wc_get_template( 'myaccount/password-reset-invalid.php' ); ?>
			<?php else : ?>
				<?php while ( have_posts() ) : ?>
					<?php the_post(); ?>
					<?php the_content(); ?>
				<?php endwhile; ?>
			<?php endif; ?>
		</div>
	</div>
</main>

<?php get_footer(); ?>
