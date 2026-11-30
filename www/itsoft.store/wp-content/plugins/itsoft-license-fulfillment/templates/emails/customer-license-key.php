<?php
/** Branded customer license-key email. */

defined( 'ABSPATH' ) || exit;

$recipient  = $order->get_billing_email();
$order_url  = $order->get_checkout_order_received_url();
$row_count  = count( $license_rows );
$first_name = $row_count ? (string) $license_rows[0]['product_name'] : '';
$theme_assets = get_template_directory_uri() . '/assets';
$logo_url     = $theme_assets . '/images/paper/wordmark-email.png';
$is_preview   = is_array( $paper_preview ?? null ) && 'local' === wp_get_environment_type();
$subject_product = $is_preview ? $paper_preview['subject_product'] : $first_name;
$order_number    = $is_preview ? $paper_preview['order_number'] : $order->get_order_number();
$heading         = 1 === $row_count ? sprintf( 'Ваш ключ для %s', $subject_product ) : 'Ваши лицензионные ключи';
?>
<!doctype html>
<html lang="ru">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title><?php echo esc_html( $heading ); ?></title>
	<style>
		@font-face {
			font-family: Inter;
			font-style: normal;
			font-weight: 100 900;
			src: url('<?php echo esc_url( $theme_assets . '/fonts/inter/Inter-Latin-Variable.woff2' ); ?>') format('woff2');
		}
		@font-face {
			font-family: Inter;
			font-style: normal;
			font-weight: 100 900;
			src: url('<?php echo esc_url( $theme_assets . '/fonts/inter/Inter-Cyrillic-Variable.woff2' ); ?>') format('woff2');
			unicode-range: U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
		}
		@media only screen and (max-width: 600px) {
			.itsoft-email-shell { padding: 28px 16px !important; }
			.itsoft-email-card { width: 100% !important; padding: 0 !important; }
			.itsoft-email-logo { width: 122px !important; height: 25px !important; }
			.itsoft-email-title { font-size: 28px !important; line-height: 39px !important; }
			.itsoft-email-key { font-size: 21px !important; line-height: 29px !important; overflow-wrap: anywhere !important; }
			.itsoft-email-pad { padding-left: 22px !important; padding-right: 22px !important; }
			.itsoft-email-first { padding-top: 22px !important; }
			.itsoft-email-last { padding-bottom: 22px !important; }
		}
	</style>
</head>
<body style="margin:0;padding:0;background:#F6F3FB;color:#221A31;font-family:Inter,Arial,sans-serif;">
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;background:#F6F3FB;">
		<tr>
			<td class="itsoft-email-shell" align="center" style="padding:64px 16px;">
				<table class="itsoft-email-card" role="presentation" width="620" cellspacing="0" cellpadding="0" border="0" style="width:620px;max-width:100%;border-collapse:separate;background:#FFFFFF;border-radius:18px;">
					<tr><td class="itsoft-email-pad itsoft-email-first" style="padding:40px 40px 0;font-size:0;line-height:0;">
						<a href="<?php echo esc_url( home_url( '/' ) ); ?>" style="display:inline-block;vertical-align:top;text-decoration:none;">
							<img class="itsoft-email-logo" src="<?php echo esc_url( $logo_url ); ?>" width="166" height="35" alt="Айтисофт" style="display:block;width:166px;height:35px;border:0;">
						</a>
					</td></tr>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 0;color:#655D71;font-size:14px;line-height:19px;">Кому: <?php echo esc_html( $recipient ); ?></td></tr>
					<tr><td class="itsoft-email-title itsoft-email-pad" style="padding:22px 40px 0;color:#221A31;font-size:34px;font-weight:600;line-height:47px;"><?php echo esc_html( $heading ); ?></td></tr>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 0;color:#342940;font-size:16px;font-weight:500;line-height:22px;">Заказ № <?php echo esc_html( $order_number ); ?><?php echo $first_name ? ' · ' . esc_html( $first_name ) : ''; ?></td></tr>
					<?php foreach ( $license_rows as $index => $row ) : ?>
						<tr><td class="itsoft-email-pad" style="padding:<?php echo 0 === $index ? '22px' : '12px'; ?> 40px 0;">
							<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:separate;background:#F5F0FD;border-radius:12px;">
								<tr><td style="padding:18px 18px 0;color:#57466A;font-size:14px;font-weight:500;line-height:19px;"><?php echo esc_html( $is_preview ? 'Демонстрационный ключ' : $row['product_name'] ); ?></td></tr>
								<tr><td class="itsoft-email-key" style="padding:10px 18px 18px;color:#261A3B;font-size:26px;font-weight:600;line-height:36px;overflow-wrap:anywhere;user-select:all;"><?php echo esc_html( $row['key'] ); ?></td></tr>
							</table>
						</td></tr>
					<?php endforeach; ?>
					<tr><td class="itsoft-email-pad" style="padding:22px 40px 0;">
						<a href="<?php echo esc_url( $order_url ); ?>" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#7045E8;color:#FFFFFF;font-size:15px;font-weight:600;line-height:22px;text-decoration:none;">Скопировать ключ</a>
					</td></tr>
					<tr><td class="itsoft-email-pad itsoft-email-last" style="padding:22px 40px 40px;color:#675D72;font-size:14px;line-height:19px;"><?php echo esc_html( $is_preview ? 'Это пример письма. Для активации покупки используйте ключ из письма магазина.' : 'Сохраните ключ в безопасном месте. Кнопка откроет защищённую страницу заказа, где ключ можно скопировать.' ); ?></td></tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>
