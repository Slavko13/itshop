<?php
/**
 * Template Name: FAQ
 *
 * @package itsoft
 */

get_header();
$faq_rows = get_field( 'faq' );
$faq_rows = is_array( $faq_rows ) ? array_values( array_filter( $faq_rows, static function ( $row ) {
	return ! empty( $row['q'] );
} ) ) : array();
?>

<main class="faq-page">
	<div class="grid-container faq-page__shell">
		<nav class="breadcrumbs faq-page__breadcrumbs" aria-label="Хлебные крошки">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
		</nav>
		<h1 class="faq-page__title"><?php the_title(); ?></h1>

		<?php if ( $faq_rows && is_array( $faq_rows ) ) : ?>
			<section class="product-extra__faq faq-page__accordion" id="faq-questions" data-product-faq aria-label="Частые вопросы">
				<div class="product-extra__faq-list" data-faq-list>
					<?php foreach ( $faq_rows as $index => $faq_row ) : ?>
						<?php
						$question = isset( $faq_row['q'] ) ? trim( (string) $faq_row['q'] ) : '';
						$answer   = $faq_row['a'] ?? '';
						$is_active   = 0 === $index;
						$is_comparison = $is_active && str_contains( $question, '«без привязки»' ) && 2 === preg_match_all( '/<p\b[^>]*>/i', $answer );
						$question_id = 'faq-question-' . get_the_ID() . '-' . ( $index + 1 );
						$answer_id   = 'faq-answer-' . get_the_ID() . '-' . ( $index + 1 );
						?>
						<?php if ( 1 === $index ) : ?><div class="faq-page__follow-up"><?php endif; ?>
						<article class="product-extra__faq-item<?php echo $is_active ? ' active faq-page__featured' : ''; ?>" data-faq-item>
							<button class="product-extra__faq-question" id="<?php echo esc_attr( $question_id ); ?>" type="button" data-faq-trigger aria-controls="<?php echo esc_attr( $answer_id ); ?>" aria-expanded="<?php echo $is_active ? 'true' : 'false'; ?>">
								<span class="product-extra__faq-question-text">
									<?php if ( $is_comparison ) : ?>
										<span class="faq-page__question-wide"><?php echo esc_html( $question ); ?></span>
										<span class="faq-page__question-compact"><?php esc_html_e( 'Чем отличается лицензия с привязкой?', 'itsoft' ); ?></span>
									<?php else : ?>
										<?php echo esc_html( $question ); ?>
									<?php endif; ?>
								</span>
								<span class="product-extra__faq-icon" aria-hidden="true"><?php echo $is_active ? '−' : '+'; ?></span>
							</button>
							<div class="product-extra__faq-answer" id="<?php echo esc_attr( $answer_id ); ?>" role="region" aria-labelledby="<?php echo esc_attr( $question_id ); ?>" aria-hidden="<?php echo $is_active ? 'false' : 'true'; ?>" data-faq-content>
								<?php if ( $is_comparison ) : ?>
									<div class="product-extra__faq-answer-inner faq-page__comparison"><?php echo wp_kses_post( $answer ); ?></div>
									<details class="faq-page__comparison-compact">
										<summary><?php esc_html_e( 'Условия привязки зависят от типа лицензии. Смотрите характеристики на странице товара.', 'itsoft' ); ?></summary>
										<?php echo wp_kses_post( $answer ); ?>
									</details>
								<?php else : ?>
									<div class="product-extra__faq-answer-inner"><?php echo wp_kses_post( $answer ); ?></div>
								<?php endif; ?>
							</div>
						</article>
					<?php endforeach; ?>
					<?php if ( count( $faq_rows ) > 1 ) : ?></div><?php endif; ?>
				</div>
			</section>
		<?php endif; ?>

		<aside class="faq-page__help">
			<h2><?php esc_html_e( 'Нужна помощь?', 'itsoft' ); ?></h2>
			<p><?php esc_html_e( 'Посмотрите ответы на частые вопросы или напишите в поддержку.', 'itsoft' ); ?></p>
			<div>
				<a class="faq-page__help-mail" href="mailto:support@itsoft.ru"><?php esc_html_e( 'Написать на почту', 'itsoft' ); ?></a>
				<a class="faq-page__help-telegram" href="https://t.me/itsoft_support" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Написать в Telegram', 'itsoft' ); ?></a>
				<?php if ( $faq_rows ) : ?><a class="faq-page__help-index" href="#faq-questions"><?php esc_html_e( 'Вопросы и ответы →', 'itsoft' ); ?></a><?php endif; ?>
			</div>
		</aside>
	</div>
</main>

<?php get_footer(); ?>
