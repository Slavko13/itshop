<?php
/**
 * Paper billing/contact groups.
 *
 * @package itsoft
 * @version 3.6.0
 */

defined( 'ABSPATH' ) || exit;

$fields         = $checkout->get_checkout_fields( 'billing' );
$contact_fields = array( 'billing_email', 'billing_email_confirm' );
$buyer_fields   = array( 'billing_first_name', 'billing_last_name', 'billing_phone' );
?>

<div class="woocommerce-billing-fields paper-checkout__billing">
	<?php do_action( 'woocommerce_before_checkout_billing_form', $checkout ); ?>

	<section class="paper-checkout__panel paper-checkout__contact" aria-labelledby="paper-contact-title">
		<h2 id="paper-contact-title"><?php esc_html_e( 'Контактная информация', 'itsoft' ); ?></h2>
		<div class="paper-checkout__field-grid paper-checkout__field-grid--contact">
			<?php
			foreach ( $contact_fields as $field_key ) {
				if ( isset( $fields[ $field_key ] ) ) {
					woocommerce_form_field( $field_key, $fields[ $field_key ], $checkout->get_value( $field_key ) );
				}
			}
			?>
		</div>
		<p class="paper-checkout__hint"><?php esc_html_e( 'Ключ активации придёт на этот e-mail после подтверждения оплаты.', 'itsoft' ); ?></p>

		<?php if ( is_user_logged_in() ) : ?>
			<span class="paper-checkout__account-badge"><?php esc_html_e( 'Вы вошли в личный кабинет', 'itsoft' ); ?></span>
		<?php elseif ( $checkout->is_registration_enabled() && ! $checkout->is_registration_required() ) : ?>
			<label class="woocommerce-form__label woocommerce-form__label-for-checkbox paper-checkout__create-account" for="createaccount">
				<input class="woocommerce-form__input woocommerce-form__input-checkbox input-checkbox" id="createaccount" <?php checked( true === $checkout->get_value( 'createaccount' ), true ); ?> type="checkbox" name="createaccount" value="1">
				<span><?php esc_html_e( 'Создать учётную запись в Айтисофт', 'itsoft' ); ?></span>
			</label>
		<?php endif; ?>
	</section>

	<section class="paper-checkout__panel paper-checkout__buyer" aria-labelledby="paper-buyer-title">
		<h2 id="paper-buyer-title"><?php esc_html_e( 'Данные покупателя', 'itsoft' ); ?></h2>
		<div class="paper-checkout__field-grid paper-checkout__field-grid--buyer">
			<?php
			foreach ( $buyer_fields as $field_key ) {
				if ( isset( $fields[ $field_key ] ) ) {
					woocommerce_form_field( $field_key, $fields[ $field_key ], $checkout->get_value( $field_key ) );
				}
			}
			?>
		</div>
	</section>

	<?php do_action( 'woocommerce_after_checkout_billing_form', $checkout ); ?>
</div>

<?php if ( ! is_user_logged_in() && $checkout->is_registration_enabled() ) : ?>
	<div class="woocommerce-account-fields">
		<?php do_action( 'woocommerce_before_checkout_registration_form', $checkout ); ?>
		<?php if ( $checkout->get_checkout_fields( 'account' ) ) : ?>
			<div class="create-account">
				<?php foreach ( $checkout->get_checkout_fields( 'account' ) as $field_key => $field ) : ?>
					<?php woocommerce_form_field( $field_key, $field, $checkout->get_value( $field_key ) ); ?>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
		<?php do_action( 'woocommerce_after_checkout_registration_form', $checkout ); ?>
	</div>
<?php endif; ?>
