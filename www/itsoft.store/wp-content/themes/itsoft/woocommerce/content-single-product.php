<?php
/**
 * The template for displaying product content in the single-product.php template
 *
 * Override this template by copying it to yourtheme/woocommerce/content-single-product.php
 *
 * @see     https://woocommerce.com/document/template-structure/
 * @package WooCommerce\Templates
 * @version 3.6.0
 */

defined( 'ABSPATH' ) || exit;

global $product;

/**
 * Hook: woocommerce_before_single_product.
 *
 * @hooked woocommerce_output_all_notices - 10
 */
do_action( 'woocommerce_before_single_product' );

if ( post_password_required() ) {
	echo get_the_password_form(); // WPCS: XSS ok.
	return;
}

$single_product_context = array(
	'product_id'   => get_the_ID(),
	'product_card' => array(),
	'extra'        => array(),
	'content'      => array(),
	'faq'          => array(),
);

if ( $product instanceof WC_Product ) {
	$single_product_context = wp_parse_args(
		Itsoft_Product_Single_Controller::get_context( $product ),
		$single_product_context
	);
}

$product_card_context = $single_product_context['product_card'];

// Paper treats variation selection as an explicit step on the product page.
// Catalogue cards may still use WooCommerce defaults, but a single variable
// product must start without a preselected option.
if ( $product instanceof WC_Product_Variable && isset( $product_card_context['variations'] ) ) {
	$product_card_context['variations']['active_id'] = null;
}

$product_purchase_context = wp_parse_args(
	$single_product_context['purchase'] ?? array(),
	array(
		'category'          => '',
		'sku'               => '',
		'is_virtual'        => false,
		'fulfilment_label'  => '',
		'fulfilment_detail' => '',
		'stock_label'       => '',
		'stock_state'       => 'unavailable',
		'short_description' => '',
		'steps'             => array(),
	)
);

$product_extra_context = wp_parse_args(
	$single_product_context['extra'],
	array(
		'attributes'                  => array(),
		'tags'                        => array(),
		'download'                    => array(),
		'has_tags'                    => false,
		'has_download'                => false,
		'should_render_download_wide' => false,
		'show_secondary_download'     => false,
		'content_wrapper_class'       => 'product-extra__content',
	)
);

$product_content_context = wp_parse_args(
	$single_product_context['content'],
	array(
		'has_content' => false,
		'rendered'    => '',
	)
);

$product_faq_context = wp_parse_args(
	$single_product_context['faq'],
	array(
		'items'     => array(),
		'has_items' => false,
	)
);

$product_id            = (int) $single_product_context['product_id'];
$product_package_items = array();
if ( function_exists( 'get_field' ) ) {
	$package_rows = get_field( 'itsoft_package_items', $product_id );
	if ( is_array( $package_rows ) ) {
		foreach ( $package_rows as $package_row ) {
			$title   = trim( (string) ( $package_row['title'] ?? '' ) );
			$icon    = $package_row['icon'] ?? 0;
			$icon_id = is_array( $icon ) ? absint( $icon['ID'] ?? $icon['id'] ?? 0 ) : absint( $icon );
			if ( '' === $title || ! $icon_id ) {
				continue;
			}
			$product_package_items[] = array( 'title' => $title, 'icon_id' => $icon_id );
		}
	}
}
if ( $product_package_items ) {
	$product_extra_context['tags']                    = array();
	$product_extra_context['has_tags']                = false;
	$product_extra_context['show_secondary_download'] = false;
	$product_extra_context['should_render_download_wide'] = ! empty( $product_extra_context['has_download'] );
}
$cart_context = isset( $product_card_context['cart'] ) && is_array( $product_card_context['cart'] )
	? $product_card_context['cart']
	: array();
$has_selected_variation = ! ( $product instanceof WC_Product_Variable )
	|| ! empty( $product_card_context['variations']['active_id'] );
$has_extra_content = ! empty( $product_extra_context['attributes'] )
	|| ! empty( $product_extra_context['has_tags'] )
	|| ! empty( $product_extra_context['has_download'] )
	|| ! empty( $product_content_context['has_content'] )
	|| ! empty( $product_faq_context['has_items'] )
	|| ! empty( $product_package_items );
$has_about_content = ! empty( $product_extra_context['attributes'] )
	|| ! empty( $product_content_context['has_content'] )
	|| ! empty( $product_faq_context['has_items'] );

// The isolated Paper fixtures only set the visual state and never save subscriptions.
$paper_stock_fixture = '';
if ( 'local' === wp_get_environment_type() && defined( 'WP_DEBUG' ) && WP_DEBUG && isset( $_GET['paper_stock_fixture'] ) && is_string( $_GET['paper_stock_fixture'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$requested_fixture = sanitize_key( wp_unslash( $_GET['paper_stock_fixture'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
	if ( in_array( $requested_fixture, array( 'base', 'invalid', 'success' ), true ) ) {
		$paper_stock_fixture = $requested_fixture;
	}
}
$stock_service = class_exists( 'ITSoft_LF_Stock_Notifications' );
$stock_result = $stock_service ? ITSoft_LF_Stock_Notifications::result() : array( 'state' => 'base', 'email' => '', 'variant' => 0 );
$stock_variants = $stock_service && ! $paper_stock_fixture ? ITSoft_LF_Stock_Notifications::unavailable_variants( $product ) : array();
$stock_notification_state = $paper_stock_fixture ?: $stock_result['state'];
$stock_notification_email = $paper_stock_fixture
	? ( 'invalid' === $stock_notification_state ? 'anna@' : 'anna@example.com' )
	: $stock_result['email'];
$show_stock_notification = $paper_stock_fixture || 'base' !== $stock_result['state'] || $stock_variants
	|| ( $stock_service && ITSoft_LF_Stock_Notifications::can_subscribe( $product ) );
$product_out_of_stock = $paper_stock_fixture || ! $product->is_in_stock();
$has_key_choice = ! empty( $product_card_context['variations']['items'] ) && $product instanceof WC_Product_Variable;
$product_page_classes = array_filter( array(
	'product-page',
	$product_out_of_stock ? 'product-page--stock-notify' : '',
	$has_key_choice ? 'product-page--key-choice' : '',
) );
?>

<div id="product-<?php the_ID(); ?>" <?php wc_product_class( $product_page_classes, $product ); ?>>

	<!-- Breadcrumbs -->
	<nav class="breadcrumbs" aria-label="Хлебные крошки">
		<?php if ( $paper_stock_fixture ) : ?>
			<a class="breadcrumbs__link" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Главная', 'itsoft' ); ?></a>
			<span class="breadcrumbs__separator" aria-hidden="true">/</span>
			<a class="breadcrumbs__link" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>"><?php esc_html_e( 'Каталог', 'itsoft' ); ?></a>
			<span class="breadcrumbs__separator" aria-hidden="true">/</span>
			<span><?php esc_html_e( 'Microsoft Office', 'itsoft' ); ?></span>
			<span class="breadcrumbs__separator paper-stock-breadcrumb--product" aria-hidden="true">/</span>
			<span class="paper-stock-breadcrumb--product"><?php esc_html_e( 'Office 2024 LTSC Professional Plus', 'itsoft' ); ?></span>
		<?php else : ?>
			<?php kama_breadcrumbs( ' ', array( 'post_type_archive' => __( 'Каталог', 'itsoft' ) ), array( 'prefer_deepest_term' => $has_key_choice ) ); ?>
		<?php endif; ?>
	</nav>

	<section class="product-top" aria-labelledby="product-title-<?php echo esc_attr( $product_id ); ?>">
		<div class="product-images" aria-label="Изображения товара">
			<?php
			/**
			 * Hook: woocommerce_before_single_product_summary.
			 *
			 * @hooked woocommerce_show_product_sale_flash - 10
			 * @hooked woocommerce_show_product_images - 20
			 */
			do_action( 'woocommerce_before_single_product_summary' );
			?>
		</div>

		<div class="product-details">
			<div class="summary entry-summary product-purchase">
				<div class="product-purchase__labels">
					<?php if ( $product_purchase_context['category'] ) : ?>
						<span class="product-purchase__category"><?php echo esc_html( $product_purchase_context['category'] ); ?></span>
					<?php endif; ?>
					<span class="product-purchase__type product-purchase__type--<?php echo $product_purchase_context['is_virtual'] ? 'digital' : 'physical'; ?>">
						<?php echo esc_html( $product_purchase_context['fulfilment_label'] ); ?>
					</span>
				</div>

				<h1 class="product-title" id="product-title-<?php echo esc_attr( $product_id ); ?>"><?php the_title(); ?></h1>

				<div class="product-purchase__meta">
				<?php
				if ( $paper_stock_fixture ) {
					echo '<span class="rating__count">' . esc_html__( 'Пока нет отзывов', 'itsoft' ) . '</span>';
				} else {
					get_template_part(
						'woocommerce/partials/product',
						'rating',
						array(
							'product_card' => $product_card_context,
						)
					);
				}
				?>
					<?php if ( ! $has_key_choice || $product_out_of_stock || 'available' !== $product_purchase_context['stock_state'] ) : ?>
						<span class="product-stock product-stock--<?php echo esc_attr( $product_out_of_stock ? 'unavailable' : $product_purchase_context['stock_state'] ); ?>">
							<span class="product-stock__dot" aria-hidden="true"></span>
							<?php echo esc_html( $product_out_of_stock ? __( 'Нет в наличии', 'itsoft' ) : $product_purchase_context['stock_label'] ); ?>
						</span>
					<?php endif; ?>
					<?php if ( $product_purchase_context['sku'] ) : ?>
						<span class="product-purchase__sku">Артикул: <?php echo esc_html( $product_purchase_context['sku'] ); ?></span>
					<?php endif; ?>
				</div>

				<?php if ( $paper_stock_fixture || $product_purchase_context['short_description'] ) : ?>
					<div class="product-purchase__lead"><?php echo $paper_stock_fixture ? esc_html__( 'Бессрочная лицензия для одного ПК с Windows 10 или 11.', 'itsoft' ) : wp_kses_post( $product_purchase_context['short_description'] ); ?></div>
				<?php endif; ?>

				<?php if ( $show_stock_notification ) : ?>
					<div class="product-stock-notify" id="stock-notify-<?php echo esc_attr( $product_id ); ?>" data-stock-notify-state="<?php echo esc_attr( $stock_notification_state ); ?>"<?php echo $paper_stock_fixture ? ' data-paper-fixture="true"' : ''; ?>>
						<?php if ( 'success' === $stock_notification_state ) : ?>
							<div class="product-stock-notify__success" role="status">
								<span class="product-stock-notify__icon" aria-hidden="true">
									<svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="4.5" width="18" height="13" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="m3 6 8 6 8-6" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
								</span>
								<span class="product-stock-notify__success-copy">
									<strong><?php esc_html_e( 'Заявка принята', 'itsoft' ); ?></strong>
									<span><?php /* translators: %s: e-mail address supplied by the customer. */ echo esc_html( sprintf( __( 'Когда ключи появятся в продаже, мы напишем на %s.', 'itsoft' ), $stock_notification_email ) ); ?></span>
								</span>
							</div>
						<?php else : ?>
							<p class="product-stock-notify__lead"><?php esc_html_e( 'Оставьте e-mail. Мы напишем, когда ключи снова появятся в продаже.', 'itsoft' ); ?></p>
							<form class="product-stock-notify__form" method="post" action="<?php echo esc_url( $product->get_permalink() . '#stock-notify-' . $product_id ); ?>" novalidate aria-label="<?php esc_attr_e( 'Уведомление о поступлении товара', 'itsoft' ); ?>"<?php if ( $stock_service && ! $paper_stock_fixture ) : ?> data-stock-nonce-url="<?php echo esc_url( admin_url( 'admin-ajax.php', 'relative' ) ); ?>" data-stock-product="<?php echo esc_attr( $product_id ); ?>"<?php endif; ?>>
								<?php if ( $stock_service && ! $paper_stock_fixture ) : ?>
									<input type="hidden" name="<?php echo esc_attr( ITSoft_LF_Stock_Notifications::FORM_FIELD ); ?>" value="1" />
									<?php wp_nonce_field( ITSoft_LF_Stock_Notifications::nonce_action( $product_id ), ITSoft_LF_Stock_Notifications::NONCE_FIELD, false ); ?>
								<?php endif; ?>
								<?php if ( $stock_variants ) : ?>
									<label class="product-stock-notify__label" for="stock-notify-variation-<?php echo esc_attr( $product_id ); ?>"><?php esc_html_e( 'Недоступный вариант', 'itsoft' ); ?></label>
									<select name="stock_notify_variation" id="stock-notify-variation-<?php echo esc_attr( $product_id ); ?>" required>
										<option value=""><?php esc_html_e( 'Выберите вариант', 'itsoft' ); ?></option>
										<?php foreach ( $stock_variants as $variant_id => $variant ) : ?>
											<option value="<?php echo esc_attr( $variant_id ); ?>" <?php selected( $stock_result['variant'], $variant_id ); ?>><?php echo esc_html( wc_get_formatted_variation( $variant, true ) ?: $variant->get_name() ); ?></option>
										<?php endforeach; ?>
									</select>
								<?php endif; ?>
								<label class="product-stock-notify__label" for="stock-notify-email-<?php echo esc_attr( $product_id ); ?>"><?php esc_html_e( 'Ваш e-mail', 'itsoft' ); ?></label>
								<div class="product-stock-notify__controls">
									<input
										class="product-stock-notify__input<?php echo 'invalid' === $stock_notification_state ? ' is-invalid' : ''; ?>"
										type="email"
										id="stock-notify-email-<?php echo esc_attr( $product_id ); ?>"
										name="stock_notify_email"
										value="<?php echo esc_attr( $paper_stock_fixture && 'base' === $stock_notification_state ? '' : $stock_notification_email ); ?>"
										placeholder="name@example.com"
										required
										<?php echo 'invalid' === $stock_notification_state ? 'aria-invalid="true"' : ''; ?>
										<?php if ( in_array( $stock_notification_state, array( 'invalid', 'failure' ), true ) ) : ?>aria-describedby="stock-notify-error-<?php echo esc_attr( $product_id ); ?>"<?php endif; ?>
									/>
									<button class="product-stock-notify__submit" type="submit"><?php esc_html_e( 'Сообщить о поступлении', 'itsoft' ); ?></button>
								</div>
								<?php if ( 'invalid' === $stock_notification_state ) : ?>
									<p class="product-stock-notify__error" role="alert" id="stock-notify-error-<?php echo esc_attr( $product_id ); ?>"><?php esc_html_e( 'Введите полный e-mail, например name@example.com.', 'itsoft' ); ?></p>
								<?php elseif ( 'failure' === $stock_notification_state ) : ?>
									<p class="product-stock-notify__error" role="alert" id="stock-notify-error-<?php echo esc_attr( $product_id ); ?>"><?php esc_html_e( 'Не удалось сохранить заявку. Проверьте наличие товара и попробуйте ещё раз.', 'itsoft' ); ?></p>
								<?php endif; ?>
							</form>
						<?php endif; ?>
					</div>
				<?php endif; ?>

				<?php
				get_template_part(
					'woocommerce/partials/product',
					'variation-options',
					array(
						'product_card' => $product_card_context,
					)
				);
				?>
				<div class="product-purchase__price-block">
					<span class="product-purchase__price-label">Стоимость</span>
					<?php if ( $has_key_choice ) : ?><span class="product-purchase__from"><?php esc_html_e( 'от', 'itsoft' ); ?></span><?php endif; ?>
					<?php
				get_template_part(
					'woocommerce/partials/product',
					'price-line',
					array(
						'product_card' => $product_card_context,
					)
				);
					?>
				</div>

				<div class="product-fulfilment product-fulfilment--digital">
					<span class="product-fulfilment__icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
					</span>
					<span class="product-fulfilment__copy">
						<strong><?php echo esc_html( $product_purchase_context['fulfilment_label'] ); ?></strong>
						<span><?php echo esc_html( $product_purchase_context['fulfilment_detail'] ); ?></span>
					</span>
				</div>

				<div class="product-purchase__actions">
					<button
						class="product-purchase__checkout"
						type="button"
						data-product-quick-buy
						data-cart-url="<?php echo esc_url( wc_get_cart_url() ); ?>"
						<?php echo empty( $cart_context['is_purchasable'] ) || empty( $cart_context['is_in_stock'] ) || ! $has_selected_variation ? 'disabled' : ''; ?>
					>
						<?php esc_html_e( 'Купить в 1 клик', 'itsoft' ); ?> <span class="product-purchase__checkout-arrow" aria-hidden="true">→</span>
					</button>
					<?php
					get_template_part(
						'woocommerce/partials/product',
						'cart',
						array(
							'product_card' => $product_card_context,
							'button_label' => __( 'В корзину', 'itsoft' ),
						)
					);
					?>
				</div>

				<?php if ( ! empty( $product_extra_context['download']['button_url'] ) ) : ?>
					<a class="product-purchase__download" href="<?php echo esc_url( $product_extra_context['download']['button_url'] ); ?>">
						<span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3v11m-4-4 4 4 4-4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
						<?php esc_html_e( 'Скачать программу', 'itsoft' ); ?>
					</a>
				<?php endif; ?>

				<ul class="product-assurances" aria-label="Преимущества покупки">
					<li><span aria-hidden="true">✓</span> Безопасное оформление</li>
					<li><span aria-hidden="true">✓</span> Поддержка по заказу</li>
					<li><span aria-hidden="true">✓</span> Данные доступны в кабинете</li>
				</ul>
			</div>
		</div>
	</section>

	<div class="product-benefits" aria-label="Условия покупки">
		<div class="product-benefit"><span class="product-benefit__icon" aria-hidden="true">01</span><span><strong>Получение на e-mail</strong><small>После подтверждения оплаты</small></span></div>
		<div class="product-benefit"><span class="product-benefit__icon" aria-hidden="true">02</span><span><strong>Понятный статус</strong><small>Заказ виден в личном кабинете</small></span></div>
		<div class="product-benefit"><span class="product-benefit__icon" aria-hidden="true">03</span><span><strong>Помощь специалиста</strong><small>Подскажем по покупке и активации</small></span></div>
	</div>

	<?php if ( $has_extra_content || ! empty( $product_purchase_context['steps'] ) ) : ?>
	<div class="product-extra" id="product-information">
		<?php if ( $has_about_content ) : ?>
		<div class="product-extra__layout">
			<?php if ( ! empty( $product_extra_context['attributes'] ) ) : ?>
			<aside class="product-extra__info" aria-label="Характеристики товара">
				<?php
				get_template_part(
					'woocommerce/partials/product-extra',
					'attrs',
					array( 'attributes' => $product_extra_context['attributes'] )
				);
				?>
			</aside>
			<?php endif; ?>

			<div class="product-extra__about">
			<?php
			get_template_part(
				'woocommerce/partials/product-extra',
				'about',
				array(
					'product_id' => $product_id,
					'content'    => $product_content_context,
					'faq'        => array( 'items' => array(), 'has_items' => false ),
					'extra'      => $product_extra_context,
				)
			);
			?>
			</div>
		</div>
		<?php endif; ?>

		<?php if ( $product_package_items ) : ?>
		<section class="product-package" aria-labelledby="product-package-title">
			<div class="product-section-heading product-package__heading">
				<h2 id="product-package-title">
					<span class="product-package__title-desktop"><?php esc_html_e( 'В пакет входят', 'itsoft' ); ?></span>
					<span class="product-package__title-mobile"><?php esc_html_e( 'Приложения в пакете', 'itsoft' ); ?></span>
				</h2>
			</div>
			<ul class="product-package__list">
				<?php foreach ( $product_package_items as $package_item ) : ?>
				<li class="product-package__item">
					<?php echo wp_get_attachment_image( $package_item['icon_id'], 'thumbnail', false, array( 'class' => 'product-package__icon', 'loading' => 'lazy', 'decoding' => 'async' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
					<strong><?php echo esc_html( $package_item['title'] ); ?></strong>
				</li>
				<?php endforeach; ?>
			</ul>
		</section>
		<?php endif; ?>

		<?php if ( $product_extra_context['has_tags'] || $product_extra_context['has_download'] ) : ?>
		<div class="product-extra__resources">
			<?php
			get_template_part(
				'woocommerce/partials/product-extra',
				'info',
				array(
					'tags'                        => $product_extra_context['tags'],
					'has_tags'                    => $product_extra_context['has_tags'],
					'download'                    => $product_extra_context['download'],
					'has_download'                => $product_extra_context['has_download'],
					'should_render_download_wide' => $product_extra_context['should_render_download_wide'],
				)
			);
			?>
		</div>
		<?php endif; ?>

		<?php if ( ! empty( $product_purchase_context['steps'] ) ) : ?>
		<section class="product-steps" aria-labelledby="product-steps-title">
			<div class="product-section-heading">
				<span>ПОСЛЕ ПОКУПКИ</span>
				<h2 id="product-steps-title"><?php echo $product_purchase_context['is_virtual'] ? 'Как получить и активировать' : 'Как получить заказ'; ?></h2>
			</div>
			<ol class="product-steps__list">
				<?php foreach ( $product_purchase_context['steps'] as $index => $step ) : ?>
					<li class="product-step"><span class="product-step__number"><?php echo esc_html( (string) ( $index + 1 ) ); ?></span><span><strong><?php echo esc_html( $step['title'] ); ?></strong><small><?php echo esc_html( $step['text'] ); ?></small></span></li>
				<?php endforeach; ?>
			</ol>
		</section>
		<?php endif; ?>

		<?php if ( ! empty( $product_faq_context['has_items'] ) ) : ?>
		<section class="product-extra__questions" aria-label="Вопросы о товаре">
			<?php
			get_template_part(
				'woocommerce/partials/product-extra',
				'about',
				array(
					'product_id' => $product_id,
					'content'    => array( 'has_content' => false, 'rendered' => '' ),
					'faq'        => $product_faq_context,
					'extra'      => array( 'content_wrapper_class' => 'product-extra__questions-content' ),
				)
			);
			?>
		</section>
		<?php endif; ?>
	</div>
	<?php endif; ?>

	<div class="product-bottom">
		<?php get_template_part( 'woocommerce/partials/product', 'reviews' ); ?>
		<?php get_template_part( 'woocommerce/partials/product', 'upsells' ); ?>
	</div>

	<div class="product-sticky-buy" data-product-sticky hidden>
		<div class="product-sticky-buy__copy">
			<span class="product-sticky-buy__label"><?php echo esc_html( $product_purchase_context['fulfilment_label'] ); ?></span>
			<strong class="product-sticky-buy__price" data-sticky-price></strong>
		</div>
		<button class="product-sticky-buy__button" type="button" data-product-sticky-action <?php echo empty( $cart_context['is_purchasable'] ) || empty( $cart_context['is_in_stock'] ) ? 'disabled' : ''; ?>>
			<?php echo ! empty( $cart_context['is_in_stock'] ) ? 'В корзину' : 'Нет в наличии'; ?>
		</button>
	</div>

</div>

<?php do_action( 'woocommerce_after_single_product' ); ?>
