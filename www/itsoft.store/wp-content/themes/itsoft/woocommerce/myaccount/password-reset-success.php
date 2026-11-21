<?php
/**
 * Password reset success state.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;
?>

<div class="account-recovery account-recovery--success" data-recovery-state="success">
	<section class="account-recovery__card">
		<span class="account-recovery__icon" aria-hidden="true">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6.5 12.5L10.5 16.5L18 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
		</span>
		<h2>Теперь можно войти</h2>
		<p class="account-recovery__intro">Используйте новый пароль для входа в личный кабинет.</p>
		<a class="account-recovery__primary" href="<?php echo esc_url( wc_get_page_permalink( 'myaccount' ) ); ?>">Войти в кабинет →</a>
	</section>

	<aside class="account-recovery__tip">
		<div>
			<strong>Доступ к вашим покупкам</strong>
			<p>В кабинете доступны заказы, лицензионные ключи и данные профиля.</p>
		</div>
	</aside>
</div>
