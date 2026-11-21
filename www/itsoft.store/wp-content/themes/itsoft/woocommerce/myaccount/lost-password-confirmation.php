<?php
/**
 * Lost password confirmation.
 *
 * @package itsoft
 * @version 3.9.0
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_lost_password_confirmation_message' );
?>

<div class="account-recovery account-recovery--sent" data-recovery-state="sent">
	<section class="account-recovery__card">
		<span class="account-recovery__icon" aria-hidden="true">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M5 7L12 12.5L19 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
		</span>
		<h2>Ссылка для восстановления</h2>
		<p class="account-recovery__intro">Если аккаунт есть, на указанный адрес придёт письмо со ссылкой.</p>
		<p class="account-recovery__note">Не нашли письмо? Проверьте «Спам» или запросите ссылку ещё раз.</p>
		<a class="account-recovery__primary" href="<?php echo esc_url( wc_get_page_permalink( 'myaccount' ) ); ?>">Вернуться ко входу →</a>
		<a class="account-recovery__secondary" href="<?php echo esc_url( wc_lostpassword_url() ); ?>">Запросить ссылку ещё раз</a>
	</section>

	<aside class="account-recovery__tip">
		<div>
			<strong>Доступ к вашим покупкам</strong>
			<p>В кабинете доступны заказы, лицензионные ключи и данные профиля.</p>
		</div>
	</aside>
</div>

<?php do_action( 'woocommerce_after_lost_password_confirmation_message' ); ?>
