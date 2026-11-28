<?php
/**
 * Partial: flexible product card for catalog grid.
 *
 * @package itsoft
 *
 * @var WC_Product $product
 * @var array      $context
 */

defined( 'ABSPATH' ) || exit;

if ( empty( $product ) || ! $product instanceof WC_Product ) {
	return;
}

$permalink = get_permalink( $product->get_id() );

$badges      = array();
$badge_terms = get_the_terms( $product->get_id(), 'product_cat' );

if ( $badge_terms && ! is_wp_error( $badge_terms ) ) {
	$top_level = array();
	$nested    = array();

	foreach ( $badge_terms as $term ) {
		if ( 0 === (int) $term->parent ) {
			$top_level[] = $term;
		} else {
			$nested[] = $term;
		}
	}

	$ordered_terms = array_merge( $top_level, $nested );
	$normalized_badge_names = array();

	foreach ( $ordered_terms as $term ) {
		$term_name = get_field( 'short_name', $term );
		if ( ! $term_name ) {
			$term_name = $term->name;
		}

		if ( 'microsoft-office' === $term->slug ) {
			$term_name = 'Microsoft Office';
		} elseif ( 'microsoft-windows' === $term->slug ) {
			$term_name = 'Microsoft Windows';
		}

		$term_name = preg_replace( '/^Office\s+(20\d{2})$/ui', '$1', trim( (string) $term_name ) );
		$term_name = preg_replace( '/^Microsoft\s+Office$/ui', 'Microsoft Office', trim( (string) $term_name ) );
		$normalized_name = strtolower( preg_replace( '/[^\p{L}\p{N}]+/u', '', (string) $term_name ) );

		if ( '' === $normalized_name || in_array( $normalized_name, $normalized_badge_names, true ) ) {
			continue;
		}

		$normalized_badge_names[] = $normalized_name;

		$badges[] = array(
			'name' => $term_name,
		);

		if ( count( $badges ) >= 2 ) {
			break;
		}
	}
}

$img_size       = isset( $image_size ) ? $image_size : 'catalog-card';
$image_priority = ! empty( $prioritize_image );
$is_search_card = ! empty( $search_card );
$is_upsell_card = ! empty( $upsell_card );
if ( $is_search_card || $is_upsell_card ) {
	$img_size = 'woocommerce_single';
}
$image_attrs    = array(
	'class'    => 'catalog-card__image',
	'loading'  => $image_priority ? 'eager' : 'lazy',
	'decoding' => 'async',
	'sizes'    => '(max-width: 479px) calc(50vw - 30px), (max-width: 767px) calc(50vw - 32px), (max-width: 1023px) calc(33.333vw - 36px), (max-width: 1439px) calc(25vw - 48px), 280px',
);

if ( $image_priority ) {
	$image_attrs['fetchpriority'] = 'high';
}

if ( $is_search_card ) {
	$image_attrs['sizes'] = '(max-width: 767px) 160px, 156px';
} elseif ( $is_upsell_card ) {
	$image_attrs['sizes'] = '(max-width: 767px) 84px, 184px';
}

$image = $product->get_image(
	$img_size,
	$image_attrs
);

if ( empty( $image ) ) {
	$image = wc_placeholder_img(
		$img_size,
		array(
			'class' => 'catalog-card__image',
		)
	);
}

$price_current = $context['prices']['current_display'] ?? '';
$price_regular = $context['prices']['regular_display'] ?? '';
$has_discount  = ! empty( $context['prices']['has_discount'] );
$discount      = $context['prices']['discount_percent'] ?? 0;
$price_raw     = isset( $context['prices']['current_raw'] ) ? (float) $context['prices']['current_raw'] : 0.0;
$variation_items = isset( $context['variations']['items'] ) && is_array( $context['variations']['items'] )
	? $context['variations']['items']
	: array();
$uses_variation_picker = $product->is_type( 'variable' ) && count( $variation_items ) > 0;

$rating_average = $context['rating']['average'] ?? 0;
$rating_display = $context['rating']['average_display'] ?? '';
$review_count   = $context['rating']['review_count'] ?? 0;

$rating_aria = $rating_average > 0
	? sprintf(
		/* translators: %s - product rating */
		esc_html__( 'Средняя оценка %s из 5', 'itsoft' ),
		$rating_display
	)
	: esc_html__( 'Отзывов пока нет', 'itsoft' );

$is_in_cart = false;
if ( function_exists( 'WC' ) && WC()->cart ) {
	foreach ( WC()->cart->get_cart() as $cart_item ) {
		$cart_product_id   = isset( $cart_item['product_id'] ) ? (int) $cart_item['product_id'] : 0;
		$cart_variation_id = isset( $cart_item['variation_id'] ) ? (int) $cart_item['variation_id'] : 0;
		if ( (int) $product->get_id() === $cart_product_id || (int) $product->get_id() === $cart_variation_id ) {
			$is_in_cart = true;
			break;
		}
	}
}

$button_classes = array(
	'catalog-card__buy',
	'btn',
	'button',
	'product_type_' . $product->get_type(),
);

if ( $product->is_purchasable() && $product->is_in_stock() && ! $uses_variation_picker ) {
	$button_classes[] = 'add_to_cart_button';
}

if ( $product->supports( 'ajax_add_to_cart' ) && ! $uses_variation_picker ) {
	$button_classes[] = 'ajax_add_to_cart';
}

if ( $uses_variation_picker ) {
	$button_classes[] = 'catalog-card__variation-trigger';
}

if ( $is_in_cart ) {
	$button_classes[] = 'catalog-card__buy--added';
	$button_classes[] = 'added';
}

$button_classes = implode( ' ', array_filter( array_unique( $button_classes ) ) );
$button_url     = $is_in_cart && function_exists( 'wc_get_cart_url' )
	? wc_get_cart_url()
	: ( $uses_variation_picker ? '#' : $product->add_to_cart_url() );
$button_text    = $is_in_cart
	? esc_html__( 'В корзине', 'itsoft' )
	: ( $uses_variation_picker ? esc_html__( 'В корзину', 'itsoft' ) : $product->add_to_cart_text() );
$is_available   = $product->is_purchasable() && $product->is_in_stock();
$quick_buy_url  = ( ! is_product() || $is_upsell_card ) && function_exists( 'itsoft_get_quick_buy_url' )
	? itsoft_get_quick_buy_url( $product )
	: '';
$is_home_popular = ! empty( $GLOBALS['itsoft_rendering_home_popular'] );

$variation_payload = array();
if ( $uses_variation_picker ) {
	foreach ( $variation_items as $variation_item ) {
		$variation_payload[] = array(
			'id'    => absint( $variation_item['id'] ?? 0 ),
			'label' => wp_strip_all_tags( (string) ( $variation_item['label'] ?? '' ) ),
			'price' => wp_strip_all_tags( (string) ( $variation_item['prices']['current'] ?? '' ) ),
		);
	}
}

$variation_group_label = esc_html__( 'Тип ключа', 'itsoft' );
if ( $uses_variation_picker && $product instanceof WC_Product_Variable ) {
	$variation_attributes = array_keys( $product->get_variation_attributes() );
	if ( $variation_attributes ) {
		$attribute_name = reset( $variation_attributes );
		$variation_group_label = 'pa_tip-klyucha' === $attribute_name
			? esc_html__( 'Привязка к аккаунту Microsoft', 'itsoft' )
			: wc_attribute_label( $attribute_name, $product );
	}
}

$card_classes = 'catalog-grid__item catalog-card';
$card_caption = '';
if ( $is_search_card ) {
	$product_name = $product->get_name();
	if ( preg_match( '/\(([^()]+)\)$/u', $product_name, $edition ) ) {
		$card_caption = $edition[1];
	} elseif ( ! empty( $badges[0]['name'] ) ) {
		$card_caption = $badges[0]['name'];
	}
} elseif ( $is_upsell_card ) {
	$compatible_os = $product->get_attribute( 'pa_versiya-os' );
	if ( $uses_variation_picker ) {
		$card_caption = __( 'Тип ключа на выбор', 'itsoft' );
		$button_text = __( 'Выбрать вариант', 'itsoft' );
	} elseif ( $compatible_os ) {
		$card_caption = sprintf( __( 'Для %s', 'itsoft' ), $compatible_os );
	}
}
if ( ! empty( $extra_class ) ) {
	$card_classes .= ' ' . $extra_class;
}

$catalog_caption = '';
$catalog_title   = get_the_title( $product->get_id() );
if ( 'office-dlya-macos' === ( $catalog_category_card ?? '' ) ) {
	$compatible_os = $product->get_attribute( 'pa_versiya-os' );
	if ( false !== stripos( $compatible_os, 'macOS' ) ) {
		$catalog_caption = false !== stripos( $compatible_os, 'Windows' )
			? __( 'Для Windows и macOS', 'itsoft' )
			: __( 'Для macOS', 'itsoft' );
		$catalog_title = preg_replace( '/\s*\(для Mac\)$/ui', '', $catalog_title );
	}
	$catalog_title = str_replace( array( 'Для Дома и Бизнеса', 'Для Дома' ), array( 'для дома и бизнеса', 'для дома' ), $catalog_title );
} elseif ( 'microsoft-windows' === ( $catalog_category_card ?? '' ) && preg_match( '/\(([^()]+)\)$/u', $catalog_title, $edition ) ) {
	$edition_captions = array(
		'Домашняя'         => __( 'Домашняя редакция', 'itsoft' ),
		'Профессиональная' => __( 'Профессиональная редакция', 'itsoft' ),
	);
	$catalog_caption = $edition_captions[ $edition[1] ] ?? $edition[1];
}

$metrika_categories = wp_get_post_terms( $product->get_id(), 'product_cat', array( 'fields' => 'names' ) );
$metrika_product    = array(
	'id'       => (string) ( $product->get_sku() ?: $product->get_id() ),
	'name'     => wp_strip_all_tags( $product->get_name() ),
	'brand'    => 'Microsoft',
	'category' => is_wp_error( $metrika_categories ) ? '' : implode( '/', $metrika_categories ),
	'price'    => $price_raw,
	'quantity' => 1,
);
?>

<article class="<?php echo esc_attr( $card_classes ); ?>" data-product-id="<?php echo esc_attr( $product->get_id() ); ?>" data-product-title="<?php echo esc_attr( $product->get_name() ); ?>" data-product-image="<?php echo esc_url( wp_get_attachment_image_url( $product->get_image_id(), 'thumbnail' ) ?: wc_placeholder_img_src( 'thumbnail' ) ); ?>" data-variation-label="<?php echo esc_attr( $variation_group_label ); ?>"<?php echo $uses_variation_picker ? ' data-product-variations="' . esc_attr( wp_json_encode( $variation_payload, JSON_UNESCAPED_UNICODE ) ) . '"' : ''; ?> data-metrika-product="<?php echo esc_attr( wp_json_encode( $metrika_product, JSON_UNESCAPED_UNICODE ) ); ?>" itemscope itemtype="http://schema.org/Product">
	<div class="catalog-card__media">
		<?php if ( $badges || ( $has_discount && $discount ) ) : ?>
			<div class="catalog-card__labels">
				<?php if ( $badges ) : ?>
				<div class="catalog-card__badges">
					<?php foreach ( $badges as $badge ) : ?>
						<span class="catalog-card__badge"><?php echo esc_html( $badge['name'] ); ?></span>
					<?php endforeach; ?>
				</div>
				<?php endif; ?>

				<?php if ( $has_discount && $discount ) : ?>
					<span class="catalog-card__discount">-<?php echo esc_html( $discount ); ?>%</span>
				<?php endif; ?>
			</div>
		<?php endif; ?>

		<a class="catalog-card__image-link" href="<?php echo esc_url( $permalink ); ?>">
			<?php echo $image; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
		</a>
	</div>

	<div class="catalog-card__body">
		<?php if ( $is_home_popular && $badges ) : ?>
			<div class="catalog-card__eyebrow"><?php echo esc_html( $badges[0]['name'] ); ?></div>
		<?php endif; ?>
		<div class="catalog-card__title" itemprop="name">
			<a class="catalog-card__link" href="<?php echo esc_url( $permalink ); ?>">
				<?php echo esc_html( $catalog_title ); ?>
			</a>
		</div>
		<?php if ( '' !== $card_caption ) : ?>
			<p class="catalog-card__paper-caption"><?php echo esc_html( $card_caption ); ?></p>
		<?php endif; ?>

		<div class="catalog-card__meta"<?php echo $is_home_popular ? ' hidden' : ''; ?>>
			<div class="catalog-card__rating<?php echo $rating_average > 0 ? '' : ' catalog-card__rating--empty'; ?>" role="img" aria-label="<?php echo esc_attr( $rating_aria ); ?>">
				<span class="catalog-card__rating-icon">
					<?php echo itsoft_catalog_get_icon( 'star' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				</span>
				<span class="catalog-card__rating-value"><?php echo esc_html( $rating_display ?: __( 'Нет оценок', 'itsoft' ) ); ?></span>
			</div>

			<div class="catalog-card__reviews" aria-label="<?php esc_attr_e( 'Количество отзывов', 'itsoft' ); ?>">
				<span class="catalog-card__reviews-icon">
					<?php echo itsoft_catalog_get_icon( 'chat' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				</span>
				<span class="catalog-card__reviews-count"><?php echo esc_html( number_format_i18n( (int) $review_count ) ); ?></span>
			</div>
		</div>

		<div class="catalog-card__footer">
			<?php if ( '' !== $catalog_caption ) : ?>
				<p class="catalog-card__category-caption"><?php echo esc_html( $catalog_caption ); ?></p>
			<?php endif; ?>
			<div class="catalog-card__pricing" itemprop="offers" itemscope itemtype="http://schema.org/Offer">
				<?php
				$price_current_classes = 'catalog-card__price-current';
				if ( empty( $price_regular ) ) {
					$price_current_classes .= ' catalog-card__price-current--regular';
				}
				?>
				<span class="<?php echo esc_attr( $price_current_classes ); ?>" itemprop="price"><?php echo esc_html( $price_current ); ?></span>
				<?php if ( $price_regular ) : ?>
					<span class="catalog-card__price-old"><?php echo esc_html( $price_regular ); ?></span>
				<?php endif; ?>
				<meta itemprop="price" content="<?php echo esc_attr( wc_format_decimal( $price_raw, wc_get_price_decimals() ) ); ?>" />
				<meta itemprop="priceCurrency" content="<?php echo esc_attr( get_woocommerce_currency() ); ?>" />
				<link itemprop="availability" href="<?php echo esc_url( $product->is_in_stock() ? 'http://schema.org/InStock' : 'http://schema.org/OutOfStock' ); ?>" />
			</div>

			<div class="catalog-card__actions">
				<?php if ( $is_home_popular ) : ?>
					<?php if ( $quick_buy_url || $uses_variation_picker ) : ?>
						<a
							class="catalog-card__buy catalog-card__home-quick button<?php echo $uses_variation_picker ? ' catalog-card__variation-trigger' : ''; ?>"
							href="<?php echo esc_url( $uses_variation_picker ? '#' : $quick_buy_url ); ?>"
							<?php echo $uses_variation_picker ? 'data-variation-action="quick" aria-haspopup="dialog"' : ''; ?>
							rel="nofollow"
						>
							<span><?php esc_html_e( 'Купить в 1 клик', 'itsoft' ); ?></span><span aria-hidden="true">→</span>
						</a>
					<?php endif; ?>
					<a class="catalog-card__quick-buy catalog-card__home-details button" href="<?php echo esc_url( $permalink ); ?>">
						<?php esc_html_e( 'Подробнее о товаре', 'itsoft' ); ?>
					</a>
				<?php else : ?>
				<a
					class="<?php echo esc_attr( $button_classes ); ?>"
					href="<?php echo esc_url( $button_url ); ?>"
					data-quantity="1"
					data-product_id="<?php echo esc_attr( $product->get_id() ); ?>"
					data-product_sku="<?php echo esc_attr( $product->get_sku() ); ?>"
					data-cart-state="<?php echo $is_in_cart ? 'in-cart' : 'idle'; ?>"
					data-cart-url="<?php echo esc_url( function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : '' ); ?>"
					<?php echo $uses_variation_picker ? 'data-variation-action="cart" aria-haspopup="dialog"' : ''; ?>
					aria-label="<?php echo esc_attr( $button_text . ' — ' . get_the_title( $product->get_id() ) ); ?>"
					rel="nofollow"
				>
					<span class="catalog-card__buy-label"><?php echo esc_html( $button_text ); ?></span>
					<span class="catalog-card__buy-icon" aria-hidden="true">→</span>
				</a>
				<?php if ( $is_upsell_card && ( $uses_variation_picker || ! $quick_buy_url ) ) : ?>
					<a class="catalog-card__details button" href="<?php echo esc_url( $permalink ); ?>"><?php esc_html_e( 'Подробнее о товаре', 'itsoft' ); ?></a>
				<?php elseif ( $quick_buy_url || $uses_variation_picker ) : ?>
					<a
						class="catalog-card__quick-buy button<?php echo $uses_variation_picker ? ' catalog-card__variation-trigger' : ''; ?>"
						href="<?php echo esc_url( $uses_variation_picker ? '#' : $quick_buy_url ); ?>"
						<?php echo $uses_variation_picker ? 'data-variation-action="quick" aria-haspopup="dialog"' : ''; ?>
						aria-label="<?php echo esc_attr( sprintf( __( 'Купить в 1 клик — %s', 'itsoft' ), get_the_title( $product->get_id() ) ) ); ?>"
						rel="nofollow"
					>
						<?php esc_html_e( 'Купить в 1 клик', 'itsoft' ); ?>
					</a>
				<?php endif; ?>
				<?php if ( ! $is_available ) : ?>
					<span class="catalog-card__stock-note">
						<?php esc_html_e( 'Сейчас недоступен для покупки', 'itsoft' ); ?>
					</span>
				<?php endif; ?>
				<?php endif; ?>
			</div>
		</div>
	</div>
</article>

