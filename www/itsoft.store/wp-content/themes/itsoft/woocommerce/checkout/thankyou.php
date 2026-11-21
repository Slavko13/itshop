<?php
/**
 * Paper order result states.
 *
 * @package itsoft
 * @version 8.1.0
 *
 * @var WC_Order|false $order
 */

defined( 'ABSPATH' ) || exit;

if ( ! $order ) {
	return;
}

do_action( 'woocommerce_before_thankyou', $order->get_id() );

$status = $order->get_status();
$failed = $order->has_status( 'failed' );
$paid   = $order->is_paid() || $order->has_status( array( 'processing', 'completed' ) );
$issue_status = (string) $order->get_meta( '_itsoft_lf_issue_status', true );
$email_status = (string) $order->get_meta( '_itsoft_lf_key_email_status', true );

if ( $failed ) {
	$state       = 'failed';
	$title       = __( 'Оплата не прошла', 'itsoft' );
	$description = __( 'Проверьте статус списания и попробуйте оплатить этот заказ ещё раз.', 'itsoft' );
	$notice      = __( 'Если деньги списались, обратитесь в поддержку перед повторной оплатой.', 'itsoft' );
} elseif ( $paid ) {
	$state       = 'paid';
	$title       = __( 'Заказ оплачен', 'itsoft' );
	if ( 'issued' === $issue_status && 'sent' === $email_status ) {
		$description = sprintf( __( 'Ключ активации отправлен на %s.', 'itsoft' ), $order->get_billing_email() );
		$notice      = __( 'Проверьте папку «Спам», если письмо не появилось во входящих.', 'itsoft' );
	} elseif ( 'issued' === $issue_status ) {
		$description = __( 'Ключ уже назначен заказу и доступен на защищённой странице ниже.', 'itsoft' );
		$notice      = 'failed' === $email_status
			? __( 'Письмо не доставлено. Скопируйте ключ со страницы или обратитесь в поддержку.', 'itsoft' )
			: __( 'Письмо готовится к отправке на указанный e-mail.', 'itsoft' );
	} else {
		$description = __( 'Оплата подтверждена. Мы готовим лицензионный ключ к выдаче.', 'itsoft' );
		$notice      = __( 'Ключ появится здесь и придёт на e-mail после назначения.', 'itsoft' );
	}
} else {
	$state       = 'waiting';
	$title       = __( 'Ожидаем подтверждение оплаты', 'itsoft' );
	$description = __( 'Как только оплата подтвердится, отправим ключ на указанный e-mail.', 'itsoft' );
	$notice      = __( 'Если статус долго не меняется, обратитесь в поддержку.', 'itsoft' );
}
?>

<div class="paper-order-result paper-order-result--<?php echo esc_attr( $state ); ?>">
	<section class="paper-order-result__card">
		<span class="paper-order-result__icon" aria-hidden="true">
			<?php if ( 'failed' === $state ) : ?>
				<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></svg>
			<?php elseif ( 'paid' === $state ) : ?>
				<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg>
			<?php else : ?>
				<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
			<?php endif; ?>
		</span>
		<h2><?php echo esc_html( $title ); ?></h2>
		<p><?php echo esc_html( $description ); ?></p>
		<div class="paper-order-result__notice">
			<strong><?php echo esc_html( sprintf( __( 'Заказ № %s', 'itsoft' ), $order->get_order_number() ) ); ?></strong>
			<span><?php echo esc_html( $notice ); ?></span>
		</div>
		<div class="paper-order-result__actions">
			<?php if ( $failed && $order->needs_payment() ) : ?>
				<a class="paper-button paper-button--primary" href="<?php echo esc_url( $order->get_checkout_payment_url() ); ?>"><?php esc_html_e( 'Повторить оплату', 'itsoft' ); ?> →</a>
			<?php elseif ( $paid ) : ?>
				<a class="paper-button paper-button--primary" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>"><?php esc_html_e( 'Перейти в каталог', 'itsoft' ); ?> →</a>
			<?php else : ?>
				<a class="paper-button paper-button--primary" href="<?php echo esc_url( $order->get_checkout_order_received_url() ); ?>"><?php esc_html_e( 'Обновить статус', 'itsoft' ); ?> ↻</a>
			<?php endif; ?>
			<a class="paper-order-result__support" href="https://t.me/itsoft_support" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Написать в поддержку', 'itsoft' ); ?></a>
		</div>
		<?php if ( $paid ) : ?>
			<details class="paper-order-result__email-preview">
				<summary><?php esc_html_e( 'Открыть пример письма', 'itsoft' ); ?> →</summary>
				<div class="paper-order-result__email-preview-card">
					<strong><?php esc_html_e( 'Лицензионный ключ к вашему заказу', 'itsoft' ); ?></strong>
					<span><?php echo esc_html( sprintf( __( 'Письмо для заказа №%s отправляется на %s.', 'itsoft' ), $order->get_order_number(), $order->get_billing_email() ) ); ?></span>
					<small><?php esc_html_e( 'В настоящем письме находятся ключ, название программы и ссылка на инструкцию.', 'itsoft' ); ?></small>
				</div>
			</details>
		<?php endif; ?>
	</section>

	<aside class="paper-order-result__summary">
		<h2><?php esc_html_e( 'Состав заказа', 'itsoft' ); ?></h2>
		<?php foreach ( $order->get_items() as $item ) : ?>
			<?php $product = $item->get_product(); ?>
			<div class="paper-order-result__item">
				<?php echo $product ? wp_kses_post( $product->get_image( 'woocommerce_thumbnail' ) ) : ''; ?>
				<div>
					<strong><?php echo esc_html( $item->get_name() ); ?></strong>
					<span><?php echo esc_html( sprintf( _n( '%d лицензия', '%d лицензии', (int) $item->get_quantity(), 'itsoft' ), (int) $item->get_quantity() ) ); ?> · <?php esc_html_e( 'Электронный ключ', 'itsoft' ); ?></span>
				</div>
			</div>
		<?php endforeach; ?>
		<div class="paper-order-result__total-row"><span><?php esc_html_e( 'Подытог', 'itsoft' ); ?></span><strong><?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></strong></div>
		<div class="paper-order-result__total-row paper-order-result__total"><span><?php esc_html_e( 'Итого', 'itsoft' ); ?></span><strong><?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></strong></div>
	</aside>
</div>

<div class="paper-order-result__native-hooks">
	<?php do_action( 'woocommerce_thankyou_' . $order->get_payment_method(), $order->get_id() ); ?>
	<?php do_action( 'woocommerce_thankyou', $order->get_id() ); ?>
</div>
