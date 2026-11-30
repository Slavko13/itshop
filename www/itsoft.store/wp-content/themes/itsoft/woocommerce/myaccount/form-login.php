<?php
/**
 * Customer login and registration.
 *
 * @package itsoft
 * @version 9.9.0
 */

defined( 'ABSPATH' ) || exit;

$registration_enabled = 'yes' === get_option( 'woocommerce_enable_myaccount_registration' );
$register_active      = isset( $_POST['register'] ); // phpcs:ignore WordPress.Security.NonceVerification.Missing

do_action( 'woocommerce_before_customer_login_form' );
?>

<div class="account-auth" data-account-auth data-initial-tab="<?php echo $register_active ? 'register' : 'login'; ?>">
	<section class="account-auth__card" aria-labelledby="account-auth-title">
		<?php if ( $registration_enabled ) : ?>
			<div class="account-auth__tabs screen-reader-text" role="tablist" aria-label="Вход или регистрация">
				<button class="account-auth__tab<?php echo $register_active ? '' : ' is-active'; ?>" type="button" role="tab" id="account-tab-login" aria-controls="account-panel-login" aria-selected="<?php echo $register_active ? 'false' : 'true'; ?>" data-auth-tab="login">Вход</button>
				<button class="account-auth__tab<?php echo $register_active ? ' is-active' : ''; ?>" type="button" role="tab" id="account-tab-register" aria-controls="account-panel-register" aria-selected="<?php echo $register_active ? 'true' : 'false'; ?>" data-auth-tab="register">Регистрация</button>
			</div>
		<?php endif; ?>

		<div class="account-auth__panels">
			<div class="account-auth__panel<?php echo $register_active ? '' : ' is-active'; ?>" id="account-panel-login" role="tabpanel" aria-labelledby="account-tab-login" data-auth-panel="login">
				<div class="account-auth__heading">
					<h2 id="account-auth-title">Вход в кабинет</h2>
					<p>Войдите, чтобы посмотреть статус заказа или найти лицензионный ключ.</p>
				</div>
				<form class="woocommerce-form woocommerce-form-login login account-form" method="post" novalidate>
					<?php do_action( 'woocommerce_login_form_start' ); ?>

					<p class="woocommerce-form-row form-row form-row-wide">
						<label for="username">E-mail или имя пользователя <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
						<input type="text" class="woocommerce-Input input-text" name="username" id="username" autocomplete="username" value="<?php echo ( ! empty( $_POST['username'] ) && is_string( $_POST['username'] ) ) ? esc_attr( wp_unslash( $_POST['username'] ) ) : ''; ?>" placeholder="name@example.ru" required aria-required="true">
					</p>
					<p class="woocommerce-form-row form-row form-row-wide account-form__password">
						<span class="account-form__label-row">
							<label for="password">Пароль <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
							<a class="account-auth__forgot account-auth__forgot--desktop" href="<?php echo esc_url( wc_lostpassword_url() ); ?>">Забыли пароль?</a>
						</span>
						<span class="account-form__password-control">
							<input class="woocommerce-Input input-text" type="password" name="password" id="password" autocomplete="current-password" placeholder="Введите пароль" required aria-required="true">
							<?php get_template_part( 'template-parts/account/password-toggle', null, array( 'target' => 'password' ) ); ?>
						</span>
					</p>

					<?php do_action( 'woocommerce_login_form' ); ?>

					<div class="account-form__options woocommerce-LostPassword">
						<label class="woocommerce-form__label woocommerce-form__label-for-checkbox woocommerce-form-login__rememberme account-check">
							<input class="woocommerce-form__input woocommerce-form__input-checkbox" name="rememberme" type="checkbox" id="rememberme" value="forever">
							<span>Запомнить меня</span>
						</label>
						<a class="account-auth__forgot account-auth__forgot--mobile" href="<?php echo esc_url( wc_lostpassword_url() ); ?>">Забыли пароль?</a>
					</div>

					<?php wp_nonce_field( 'woocommerce-login', 'woocommerce-login-nonce' ); ?>
					<button type="submit" class="woocommerce-button button account-form__submit" name="login" value="Войти">Войти</button>

					<?php if ( $registration_enabled ) : ?>
						<p class="account-auth__switch">Нет аккаунта? <button type="button" data-auth-tab="register">Зарегистрироваться</button></p>
					<?php endif; ?>

					<?php do_action( 'woocommerce_login_form_end' ); ?>
				</form>
			</div>

			<?php if ( $registration_enabled ) : ?>
				<?php $privacy_policy_url = get_privacy_policy_url() ?: home_url( '/privacy/' ); ?>
				<div class="account-auth__panel<?php echo $register_active ? ' is-active' : ''; ?>" id="account-panel-register" role="tabpanel" aria-labelledby="account-tab-register" data-auth-panel="register">
					<div class="account-auth__heading">
						<span class="account-auth__register-mark" aria-hidden="true">*</span>
						<h2><span class="account-auth__desktop-title">Создать аккаунт</span><span class="account-auth__mobile-title">Регистрация</span></h2>
						<p><span class="account-auth__desktop-copy">Укажите почту, с которой будете входить в личный кабинет.</span><span class="account-auth__mobile-copy">Создайте аккаунт, чтобы хранить заказы и лицензионные ключи.</span></p>
					</div>
					<form method="post" class="woocommerce-form woocommerce-form-register register account-form" <?php do_action( 'woocommerce_register_form_tag' ); ?>>
						<?php do_action( 'woocommerce_register_form_start' ); ?>

						<?php if ( 'no' === get_option( 'woocommerce_registration_generate_username' ) ) : ?>
							<p class="woocommerce-form-row form-row form-row-wide">
								<label for="reg_username">Имя пользователя <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
								<input type="text" class="woocommerce-Input input-text" name="username" id="reg_username" autocomplete="username" value="<?php echo isset( $_POST['username'] ) && is_string( $_POST['username'] ) ? esc_attr( wp_unslash( $_POST['username'] ) ) : ''; ?>" required aria-required="true">
							</p>
						<?php endif; ?>

						<p class="woocommerce-form-row form-row form-row-wide">
							<label for="reg_email">E-mail <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
							<input type="email" class="woocommerce-Input input-text" name="email" id="reg_email" autocomplete="email" value="<?php echo isset( $_POST['email'] ) && is_string( $_POST['email'] ) ? esc_attr( wp_unslash( $_POST['email'] ) ) : ''; ?>" placeholder="name@example.ru" required aria-required="true">
						</p>

						<p class="woocommerce-form-row form-row form-row-wide account-form__password">
							<label for="reg_password">Пароль <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
							<span class="account-form__password-control">
								<input type="password" class="woocommerce-Input input-text" name="password" id="reg_password" autocomplete="new-password" maxlength="4096" placeholder="Введите пароль" required aria-required="true">
								<?php get_template_part( 'template-parts/account/password-toggle', null, array( 'target' => 'reg_password' ) ); ?>
							</span>
						</p>

						<div class="account-check account-form__consent">
							<input type="checkbox" name="itsoft_registration_consent" id="reg_consent" value="1" aria-labelledby="reg_consent_text" required <?php checked( '1' === ( $_POST['itsoft_registration_consent'] ?? '' ) ); ?>>
							<span id="reg_consent_text"><label for="reg_consent">Согласен с</label> <a href="<?php echo esc_url( $privacy_policy_url ); ?>">условиями обработки данных</a></span>
						</div>

						<?php
						// The required checkbox links to the same policy. Keep other WooCommerce form extensions.
						$privacy_notice_priority = has_action( 'woocommerce_register_form', 'wc_registration_privacy_policy_text' );
						if ( false !== $privacy_notice_priority ) {
							remove_action( 'woocommerce_register_form', 'wc_registration_privacy_policy_text', $privacy_notice_priority );
						}
						do_action( 'woocommerce_register_form' );
						if ( false !== $privacy_notice_priority ) {
							add_action( 'woocommerce_register_form', 'wc_registration_privacy_policy_text', $privacy_notice_priority );
						}
						?>

						<?php wp_nonce_field( 'woocommerce-register', 'woocommerce-register-nonce' ); ?>
						<button type="submit" class="woocommerce-Button woocommerce-button button account-form__submit" name="register" value="Регистрация">Зарегистрироваться</button>
						<p class="account-auth__switch">Уже есть аккаунт? <button type="button" data-auth-tab="login">Войти</button></p>
						<?php do_action( 'woocommerce_register_form_end' ); ?>
					</form>
				</div>
			<?php endif; ?>
		</div>
	</section>

	<aside class="account-auth__aside" aria-label="Преимущества личного кабинета">
		<span class="account-auth__aside-mark" aria-hidden="true">
			<svg class="account-auth__aside-mark-desktop" width="33" height="56" viewBox="0 0 33.026 56" xmlns="http://www.w3.org/2000/svg">
				<path d="M25.46 14.79 25.46 20.25 31.01 20.25 31.01 14.79 25.56 14.79ZM25.46 3.55 25.46 9.01 31.01 9.01 31.01 3.55 25.56 3.55ZM13.41 1.21 13.41 26.02 13.1 27.95 12.47 29.77 11.52 31.5 10.06 33.31 8.7 34.53 7.33 35.44 5.13 36.45 3.04 36.96 1.26 37.06 1.26 42.83 3.46 43.04 5.87 43.75 8.8 45.47 10.58 47.19 11.84 48.91 12.78 50.94 13.3 53.06 13.41 54.68 19.38 54.68 19.59 52.45 20.53 49.72 21.89 47.59 23.36 46.07 25.35 44.55 27.55 43.54 29.44 43.04 31.64 42.83 31.64 37.06 29.23 36.87 27.45 36.36 25.88 35.65 23.89 34.33 22.21 32.71 21.16 31.29 20.01 28.96 19.59 27.44 19.38 25.73 19.48 14.69 25.25 14.59 25.25 9.21 19.48 9.11 19.48 1.21 13.51 1.21ZM16.34 35.03 16.55 35.03 19.48 38.38 21.58 39.9 18.44 42.53 16.45 44.96 13.72 41.92 11.31 40.01 14.88 36.87 16.24 35.14Z" fill="currentColor" fill-rule="evenodd"/>
			</svg>
			<span class="account-auth__aside-mark-mobile">*</span>
		</span>
		<div class="account-auth__aside-content">
			<strong>Личный кабинет It-софт</strong>
			<h2>Ваши заказы<br> и ключи активации</h2>
		</div>
	</aside>
</div>

<?php do_action( 'woocommerce_after_customer_login_form' ); ?>
