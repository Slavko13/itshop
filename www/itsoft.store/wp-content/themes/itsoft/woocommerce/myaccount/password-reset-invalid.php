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
		<?php get_template_part( 'template-parts/account/recovery-icon', null, array( 'icon' => 'key' ) ); ?>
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
