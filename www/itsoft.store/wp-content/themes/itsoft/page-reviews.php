<?php
/**
 * Template Name: Все отзывы
 *
 * @package itsoft
 */

get_header();

$reviews_context = Itsoft_All_Reviews::get_page_context();
$container_attrs = sprintf(
	'data-all-reviews data-total="%1$d" data-loaded="%2$d" data-per-page="%3$d"',
	absint( $reviews_context['total'] ),
	absint( $reviews_context['loaded'] ),
	absint( $reviews_context['per_page'] )
);

$reviews_require_login = (bool) get_option( 'comment_registration' );
$verified_only         = ( 'yes' === get_option( 'woocommerce_review_rating_verification_required' ) );
$current_user          = wp_get_current_user();
$review_products       = function_exists( 'wc_get_products' )
	? wc_get_products(
		[
			'status'  => 'publish',
			'limit'   => -1,
			'orderby' => 'title',
			'order'   => 'ASC',
		]
	)
	: [];

$review_products = array_values(
	array_filter(
		$review_products,
		static function ( $product ) use ( $verified_only, $current_user ) {
			if ( ! itsoft_is_product_available_for_sale( $product ) || ! comments_open( $product->get_id() ) ) {
				return false;
			}

			if ( ! $verified_only ) {
				return true;
			}

			return $current_user->exists()
				&& wc_customer_bought_product( $current_user->user_email, $current_user->ID, $product->get_id() );
		}
	)
);

$yandex_title = get_field( 'yandex_review_title' ) ?: __( 'Отзывы на Яндексе', 'itsoft' );
$yandex_desc  = get_field( 'yandex_review_desc' ) ?: __( 'Более 1 000 отзывов о магазине', 'itsoft' );
$yandex_text  = get_field( 'yandex_review_btn_text' ) ?: __( 'Читать на Яндексе', 'itsoft' );
$yandex_link  = get_field( 'yandex_review_btn_link' );
?>

<main class="reviews-paper">
	<div class="grid-container reviews-paper__shell">
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?>
				<?php kama_breadcrumbs( ' ' ); ?>
			<?php endif; ?>
		</nav>

		<header class="reviews-paper__intro">
			<h1><span class="reviews-paper__title-desktop"><?php esc_html_e( 'Отзывы покупателей', 'itsoft' ); ?></span><span class="reviews-paper__title-mobile"><?php esc_html_e( 'Отзывы', 'itsoft' ); ?></span></h1>
			<p><?php esc_html_e( 'Каждый месяц нас выбирают более 3 000 покупателей. Здесь они делятся опытом покупки и активации программ.', 'itsoft' ); ?></p>
		</header>

		<div class="reviews-paper__mobile-summary" aria-label="<?php esc_attr_e( 'Отзывы покупателей', 'itsoft' ); ?>">
			<span><?php esc_html_e( 'Отзывы покупателей', 'itsoft' ); ?></span>
			<strong><?php esc_html_e( 'Покупателям о магазине', 'itsoft' ); ?></strong>
			<?php if ( $yandex_link ) : ?>
				<a href="<?php echo esc_url( $yandex_link ); ?>" target="_blank" rel="nofollow noopener"><?php esc_html_e( 'Отзывы на площадке ↗', 'itsoft' ); ?></a>
			<?php else : ?>
				<span class="reviews-paper__mobile-link"><?php esc_html_e( 'Отзывы на площадке ↗', 'itsoft' ); ?></span>
			<?php endif; ?>
		</div>

		<div class="reviews-paper__layout">
			<div class="reviews-paper__reviews-column">
				<section class="reviews-paper__reviews-card" <?php echo $container_attrs; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
					<header>
						<h2><?php esc_html_e( 'Отзывы на сайте', 'itsoft' ); ?></h2>
						<span><?php echo esc_html( sprintf( _n( '%s отзыв', '%s отзывов', absint( $reviews_context['total'] ), 'itsoft' ), number_format_i18n( absint( $reviews_context['total'] ) ) ) ); ?></span>
					</header>
					<div class="product-reviews__list" data-reviews-list>
						<?php echo $reviews_context['html']; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
					</div>
					<footer class="product-reviews__footer">
						<div class="product-reviews__feedback" data-reviews-feedback aria-live="polite"></div>
						<button class="product-reviews__more" type="button" data-reviews-more <?php echo $reviews_context['has_more'] ? '' : 'hidden'; ?>>
							<?php esc_html_e( 'Показать все отзывы', 'itsoft' ); ?>
						</button>
					</footer>
				</section>

				<section class="reviews-paper__external">
					<div>
						<h2><?php echo esc_html( $yandex_title ); ?></h2>
						<p><?php echo wp_kses_post( $yandex_desc ); ?></p>
					</div>
					<?php if ( $yandex_link ) : ?>
						<a href="<?php echo esc_url( $yandex_link ); ?>" target="_blank" rel="nofollow noopener"><?php echo esc_html( $yandex_text ); ?> <span aria-hidden="true">↗</span></a>
					<?php endif; ?>
				</section>
			</div>

			<section class="page-reviews__form-card" aria-labelledby="review-form-title">
				<h2 id="review-form-title"><?php esc_html_e( 'Оставить отзыв', 'itsoft' ); ?></h2>

				<?php if ( ( $reviews_require_login || $verified_only ) && ! is_user_logged_in() ) : ?>
					<div class="page-reviews__form-notice">
						<?php
						printf(
							wp_kses_post( __( 'Отзывы могут оставлять авторизованные покупатели. <a href="%s">Войдите в аккаунт</a>, чтобы продолжить.', 'itsoft' ) ),
							esc_url( wc_get_page_permalink( 'myaccount' ) )
						);
						?>
					</div>
				<?php elseif ( empty( $review_products ) ) : ?>
					<div class="page-reviews__form-notice"><?php esc_html_e( 'Сейчас нет доступных товаров для отправки отзыва.', 'itsoft' ); ?></div>
				<?php else : ?>
					<form class="page-reviews__form" action="<?php echo esc_url( site_url( '/wp-comments-post.php' ) ); ?>" method="post">
						<div class="page-reviews__form-grid">
							<label class="page-reviews__field page-reviews__field--product" for="review-product">
								<span><?php esc_html_e( 'Товар', 'itsoft' ); ?> <b aria-hidden="true">*</b></span>
								<select id="review-product" name="comment_post_ID" data-review-product required>
									<option value=""><?php esc_html_e( 'Выберите товар', 'itsoft' ); ?></option>
									<?php foreach ( $review_products as $review_product ) : ?>
										<option value="<?php echo esc_attr( $review_product->get_id() ); ?>"><?php echo esc_html( $review_product->get_name() ); ?></option>
									<?php endforeach; ?>
								</select>
							</label>

							<div class="page-reviews__rating-field">
								<span><?php esc_html_e( 'Ваша оценка', 'itsoft' ); ?> <b aria-hidden="true">*</b></span>
								<div class="page-reviews__stars" role="radiogroup" aria-label="<?php esc_attr_e( 'Ваша оценка', 'itsoft' ); ?>">
									<?php for ( $rating = 5; $rating >= 1; $rating-- ) : ?>
										<input id="review-rating-<?php echo esc_attr( $rating ); ?>" name="rating" type="radio" value="<?php echo esc_attr( $rating ); ?>" <?php echo 5 === $rating ? 'required' : ''; ?>>
										<label for="review-rating-<?php echo esc_attr( $rating ); ?>" title="<?php echo esc_attr( sprintf( __( '%d из 5', 'itsoft' ), $rating ) ); ?>">☆</label>
									<?php endfor; ?>
								</div>
							</div>

							<label class="page-reviews__field page-reviews__field--comment" for="review-comment">
								<span><?php esc_html_e( 'Ваш отзыв', 'itsoft' ); ?> <b aria-hidden="true">*</b></span>
								<textarea id="review-comment" name="comment" rows="4" placeholder="<?php esc_attr_e( 'Как прошли покупка, получение ключа и активация?', 'itsoft' ); ?>" required></textarea>
							</label>

							<?php if ( ! is_user_logged_in() ) : ?>
								<label class="page-reviews__field page-reviews__field--author" for="review-author">
									<span><?php esc_html_e( 'Имя', 'itsoft' ); ?> <b aria-hidden="true">*</b></span>
									<input id="review-author" name="author" type="text" placeholder="<?php esc_attr_e( 'Ваше имя', 'itsoft' ); ?>" autocomplete="name" required>
								</label>
								<label class="page-reviews__field page-reviews__field--email" for="review-email">
									<span><?php esc_html_e( 'E-mail', 'itsoft' ); ?> <b aria-hidden="true">*</b></span>
									<input id="review-email" name="email" type="email" placeholder="name@example.com" autocomplete="email" required>
								</label>
							<?php endif; ?>
						</div>

						<input type="hidden" name="comment_parent" value="0">
						<input type="hidden" name="redirect_to" value="<?php echo esc_url( get_permalink() . '#all-reviews' ); ?>">
						<footer class="page-reviews__form-footer">
							<p><?php esc_html_e( 'После проверки отзыв появится на сайте.', 'itsoft' ); ?></p>
							<button class="page-reviews__submit" type="submit"><?php esc_html_e( 'Отправить отзыв', 'itsoft' ); ?></button>
						</footer>
					</form>
				<?php endif; ?>
			</section>
		</div>
	</div>
</main>

<?php get_footer(); ?>
