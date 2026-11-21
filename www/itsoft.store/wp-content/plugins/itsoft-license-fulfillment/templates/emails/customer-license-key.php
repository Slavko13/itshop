<?php
/** Branded customer license-key email. */

defined( 'ABSPATH' ) || exit;

$recipient  = $order->get_billing_email();
$order_url  = $order->get_checkout_order_received_url();
$row_count  = count( $license_rows );
$first_name = $row_count ? (string) $license_rows[0]['product_name'] : '';
$heading    = 1 === $row_count ? sprintf( 'Ваш ключ для %s', $first_name ) : 'Ваши лицензионные ключи';
$logo_url   = get_template_directory_uri() . '/assets/images/brand-logo.png';
?>
<!doctype html>
<html lang="ru">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title><?php echo esc_html( $heading ); ?></title>
	<style>
		@media only screen and (max-width: 600px) {
			.itsoft-email-shell { padding: 28px 16px !important; }
			.itsoft-email-card { width: 100% !important; padding: 0 !important; }
			.itsoft-email-logo { width: 122px !important; height: auto !important; }
			.itsoft-email-title { font-size: 28px !important; line-height: 39px !important; }
			.itsoft-email-key { font-size: 21px !important; line-height: 29px !important; overflow-wrap: anywhere !important; }
			.itsoft-email-pad { padding-left: 22px !important; padding-right: 22px !important; }
		}
	</style>
</head>
<body style="margin:0;padding:0;background:#F6F3FB;color:#221A31;font-family:Inter,Arial,sans-serif;">
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;background:#F6F3FB;">
		<tr>
			<td class="itsoft-email-shell" align="center" style="padding:64px 16px;">
				<table class="itsoft-email-card" role="presentation" width="620" cellspacing="0" cellpadding="0" border="0" style="width:620px;max-width:100%;border-collapse:separate;background:#FFFFFF;border-radius:18px;">
					<tr><td class="itsoft-email-pad" style="padding:40px 40px 0;">
						<a href="<?php echo esc_url( home_url( '/' ) ); ?>" style="display:inline-block;text-decoration:none;">
							<img class="itsoft-email-logo" src="<?php echo esc_url( $logo_url ); ?>" width="166" alt="Айтисофт" style="display:block;width:166px;height:auto;border:0;">
						</a>
					</td></tr>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 0;color:#655D71;font-size:14px;line-height:19px;">Кому: <?php echo esc_html( $recipient ); ?></td></tr>
					<tr><td class="itsoft-email-title itsoft-email-pad" style="padding:22px 40px 0;color:#221A31;font-size:34px;font-weight:600;line-height:47px;letter-spacing:-0.02em;"><?php echo esc_html( $heading ); ?></td></tr>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 0;color:#342940;font-size:16px;font-weight:500;line-height:22px;">Заказ № <?php echo esc_html( $order->get_order_number() ); ?><?php echo $first_name ? ' · ' . esc_html( $first_name ) : ''; ?></td></tr>
					<?php foreach ( $license_rows as $index => $row ) : ?>
						<tr><td class="itsoft-email-pad" style="padding:<?php echo 0 === $index ? '22px' : '12px'; ?> 40px 0;">
							<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:separate;background:#F5F0FD;border-radius:12px;">
								<tr><td style="padding:18px 18px 0;color:#57466A;font-size:14px;font-weight:500;line-height:19px;"><?php echo esc_html( $row['product_name'] ); ?></td></tr>
								<tr><td class="itsoft-email-key" style="padding:10px 18px 18px;color:#261A3B;font-family:'IBM Plex Mono',Consolas,monospace;font-size:26px;font-weight:600;line-height:36px;letter-spacing:0.01em;user-select:all;"><?php echo esc_html( $row['key'] ); ?></td></tr>
							</table>
						</td></tr>
					<?php endforeach; ?>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 0;">
						<a href="<?php echo esc_url( $order_url ); ?>" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#7045E8;color:#FFFFFF;font-size:15px;font-weight:600;line-height:22px;text-decoration:none;">Скопировать ключ</a>
					</td></tr>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 40px;color:#675D72;font-size:14px;line-height:19px;">Сохраните ключ в безопасном месте. Кнопка откроет защищённую страницу заказа, где ключ можно скопировать.</td></tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>
