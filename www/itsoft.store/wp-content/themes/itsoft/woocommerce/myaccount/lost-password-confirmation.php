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
		<?php get_template_part( 'template-parts/account/recovery-icon' ); ?>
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
