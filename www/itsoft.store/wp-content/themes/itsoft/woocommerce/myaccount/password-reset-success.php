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
		<?php get_template_part( 'template-parts/account/recovery-icon', null, array( 'icon' => 'success' ) ); ?>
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
