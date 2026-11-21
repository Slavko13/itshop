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
				<div class="account-auth__panel<?php echo $register_active ? ' is-active' : ''; ?>" id="account-panel-register" role="tabpanel" aria-labelledby="account-tab-register" data-auth-panel="register">
					<div class="account-auth__heading">
						<h2><span class="account-auth__desktop-title">Создать аккаунт</span><span class="account-auth__mobile-title">Регистрация</span></h2>
						<p><span class="account-auth__desktop-copy">Укажите почту, с которой будете входить в личный кабинет.</span><span class="account-auth__mobile-copy">Создайте аккаунт, чтобы хранить заказы и лицензионные ключи.</span></p>
					</div>
					<form method="post" class="woocommerce-form woocommerce-form-register register account-form" <?php do_action( 'woocommerce_register_form_tag' ); ?>>
						<?php do_action( 'woocommerce_register_form_start' ); ?>

						<?php if ( 'no' === get_option( 'woocommerce_registration_generate_username' ) ) : ?>
							<p class="woocommerce-form-row form-row form-row-wide">
								<label for="reg_username">Имя пользователя <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
								<input type="text" class="woocommerce-Input input-text" name="username" id="reg_username" autocomplete="username" value="<?php echo ! empty( $_POST['username'] ) ? esc_attr( wp_unslash( $_POST['username'] ) ) : ''; ?>" required aria-required="true">
							</p>
						<?php endif; ?>

						<p class="woocommerce-form-row form-row form-row-wide">
							<label for="reg_email">E-mail <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
							<input type="email" class="woocommerce-Input input-text" name="email" id="reg_email" autocomplete="email" value="<?php echo ! empty( $_POST['email'] ) ? esc_attr( wp_unslash( $_POST['email'] ) ) : ''; ?>" placeholder="name@example.ru" required aria-required="true">
						</p>

						<?php if ( 'no' === get_option( 'woocommerce_registration_generate_password' ) ) : ?>
							<p class="woocommerce-form-row form-row form-row-wide account-form__password">
								<label for="reg_password">Пароль <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
								<span class="account-form__password-control">
									<input type="password" class="woocommerce-Input input-text" name="password" id="reg_password" autocomplete="new-password" required aria-required="true">
									<?php get_template_part( 'template-parts/account/password-toggle', null, array( 'target' => 'reg_password' ) ); ?>
								</span>
							</p>
						<?php else : ?>
							<div class="account-form__notice">
								<span class="account-form__notice-icon" aria-hidden="true">
									<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
										<rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke="currentColor" stroke-width="1.7" />
										<path d="M5 7L12 12.5L19 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
									</svg>
								</span>
								<p><strong>Пароль задаётся по ссылке</strong><br>После регистрации мы отправим письмо на указанный адрес.</p>
							</div>
						<?php endif; ?>

						<?php do_action( 'woocommerce_register_form' ); ?>

						<?php wp_nonce_field( 'woocommerce-register', 'woocommerce-register-nonce' ); ?>
						<button type="submit" class="woocommerce-Button woocommerce-button button account-form__submit" name="register" value="Регистрация">Создать аккаунт</button>
						<p class="account-auth__switch">Уже есть аккаунт? <button type="button" data-auth-tab="login">Войти</button></p>
						<?php do_action( 'woocommerce_register_form_end' ); ?>
					</form>
				</div>
			<?php endif; ?>
		</div>
	</section>

	<aside class="account-auth__aside" aria-label="Преимущества личного кабинета">
		<span class="account-auth__aside-mark" aria-hidden="true">
			<svg class="account-auth__aside-mark-desktop" width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
				<path d="M20 3.5V36.5M3.5 20H36.5M8.33 8.33L31.67 31.67M31.67 8.33L8.33 31.67" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
			</svg>
			<span class="account-auth__aside-mark-mobile">*</span>
		</span>
		<div class="account-auth__aside-content">
			<strong>Личный кабинет It-софт</strong>
			<h2>Ваши заказы<br>и ключи активации</h2>
		</div>
	</aside>
</div>

<?php do_action( 'woocommerce_after_customer_login_form' ); ?>
