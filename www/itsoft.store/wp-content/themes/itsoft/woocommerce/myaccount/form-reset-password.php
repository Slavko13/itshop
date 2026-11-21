<?php
/**
 * Password reset form.
 *
 * @package itsoft
 * @version 9.2.0
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_reset_password_form' );
?>

<div class="account-recovery account-recovery--new-password" data-recovery-state="new-password">
	<section class="account-recovery__card">
		<span class="account-recovery__icon" aria-hidden="true">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8.5" cy="15.5" r="3.5" stroke="currentColor" stroke-width="1.7"/><path d="M11 13L19 5M16 5H19V8M13.5 10.5L16 13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
		</span>
		<h2>Установите новый пароль</h2>
		<p class="account-recovery__intro"><?php echo apply_filters( 'woocommerce_reset_password_message', 'После сохранения войдите с новым паролем.' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></p>

		<form method="post" class="woocommerce-ResetPassword lost_reset_password account-form">
			<p class="woocommerce-form-row form-row form-row-wide account-form__password">
				<label for="password_1">Новый пароль <span class="required" aria-hidden="true">*</span></label>
				<span class="account-form__password-control">
					<input type="password" class="woocommerce-Input input-text" name="password_1" id="password_1" autocomplete="new-password" placeholder="Введите новый пароль" required aria-required="true">
					<?php get_template_part( 'template-parts/account/password-toggle', null, array( 'target' => 'password_1' ) ); ?>
				</span>
			</p>
			<p class="woocommerce-form-row form-row form-row-wide account-form__password">
				<label for="password_2">Повторите пароль <span class="required" aria-hidden="true">*</span></label>
				<span class="account-form__password-control">
					<input type="password" class="woocommerce-Input input-text" name="password_2" id="password_2" autocomplete="new-password" placeholder="Повторите новый пароль" required aria-required="true">
					<?php get_template_part( 'template-parts/account/password-toggle', null, array( 'target' => 'password_2' ) ); ?>
				</span>
			</p>

			<input type="hidden" name="reset_key" value="<?php echo esc_attr( $args['key'] ); ?>">
			<input type="hidden" name="reset_login" value="<?php echo esc_attr( $args['login'] ); ?>">
			<?php do_action( 'woocommerce_resetpassword_form' ); ?>
			<input type="hidden" name="wc_reset_password" value="true">
			<?php wp_nonce_field( 'reset_password', 'woocommerce-reset-password-nonce' ); ?>
			<button type="submit" class="woocommerce-Button button account-form__submit" value="Сохранить пароль">Сохранить пароль →</button>
		</form>
	</section>

	<aside class="account-recovery__tip">
		<div>
			<strong>Доступ к вашим покупкам</strong>
			<p>В кабинете доступны заказы, лицензионные ключи и данные профиля.</p>
		</div>
	</aside>
</div>

<?php do_action( 'woocommerce_after_reset_password_form' ); ?>
