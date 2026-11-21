<?php
/**
 * Lost password form.
 *
 * @package itsoft
 * @version 9.2.0
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_lost_password_form' );
?>

<div class="account-recovery account-recovery--request" data-recovery-state="request">
	<section class="account-recovery__card">
		<span class="account-recovery__icon" aria-hidden="true">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M5 7L12 12.5L19 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
		</span>
		<h2>Получить ссылку для входа</h2>
		<p class="account-recovery__intro"><?php echo apply_filters( 'woocommerce_lost_password_message', 'Введите e-mail или имя пользователя. Мы отправим ссылку для восстановления.' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></p>

		<form method="post" class="woocommerce-ResetPassword lost_reset_password account-form">
			<p class="woocommerce-form-row form-row form-row-wide">
				<label for="user_login">E-mail или имя пользователя <span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Обязательное поле</span></label>
				<input class="woocommerce-Input input-text" type="text" name="user_login" id="user_login" autocomplete="username" placeholder="name@example.com" required aria-required="true">
			</p>

			<?php do_action( 'woocommerce_lostpassword_form' ); ?>

			<input type="hidden" name="wc_reset_password" value="true">
			<?php wp_nonce_field( 'lost_password', 'woocommerce-lost-password-nonce' ); ?>
			<button type="submit" class="woocommerce-Button button account-form__submit" value="Отправить ссылку">Отправить ссылку →</button>
			<a class="account-recovery__back" href="<?php echo esc_url( wc_get_page_permalink( 'myaccount' ) ); ?>">← Назад ко входу</a>
		</form>
	</section>

	<aside class="account-recovery__tip">
		<div>
			<strong>Доступ к вашим покупкам</strong>
			<p>В кабинете доступны заказы, лицензионные ключи и данные профиля.</p>
		</div>
	</aside>
</div>

<?php do_action( 'woocommerce_after_lost_password_form' ); ?>
