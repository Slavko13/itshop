<?php
/**
 * Invalid or expired password reset link.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_lost_password_form' );
?>

<div class="account-recovery account-recovery--invalid" data-recovery-state="invalid">
	<section class="account-recovery__card">
		<span class="account-recovery__icon" aria-hidden="true">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8.5" cy="15.5" r="3.5" stroke="currentColor" stroke-width="1.7"/><path d="M11 13L19 5M16 5H19V8M13.5 10.5L16 13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
		</span>
		<h2>Запросите новую ссылку</h2>
		<p class="account-recovery__intro">Срок действия ссылки истёк или она уже была использована.</p>
		<a class="account-recovery__primary" href="<?php echo esc_url( wc_lostpassword_url() ); ?>">Получить новую ссылку →</a>
	</section>

	<aside class="account-recovery__tip">
		<div>
			<strong>Доступ к вашим покупкам</strong>
			<p>В кабинете доступны заказы, лицензионные ключи и данные профиля.</p>
		</div>
	</aside>
</div>

<?php do_action( 'woocommerce_after_lost_password_form' ); ?>
