<?php
/**
 * Template Name: FAQ
 *
 * @package itsoft
 */

get_header();
$faq_rows = get_field( 'faq' );
?>

<main class="faq-page">
	<div class="grid-container faq-page__shell">
		<nav class="breadcrumbs faq-page__breadcrumbs" aria-label="Хлебные крошки">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
		</nav>
		<h1 class="faq-page__title"><?php the_title(); ?></h1>

		<?php if ( $faq_rows && is_array( $faq_rows ) ) : ?>
			<section class="product-extra__faq faq-page__accordion" data-product-faq aria-label="Частые вопросы">
				<div class="product-extra__faq-list" data-faq-list>
					<?php foreach ( $faq_rows as $index => $faq_row ) : ?>
						<?php
						$question = isset( $faq_row['q'] ) ? trim( (string) $faq_row['q'] ) : '';
						$answer   = $faq_row['a'] ?? '';
						if ( ! $question && ! trim( wp_strip_all_tags( (string) $answer ) ) ) { continue; }
						$is_active   = 0 === $index;
						$question_id = 'faq-question-' . get_the_ID() . '-' . ( $index + 1 );
						$answer_id   = 'faq-answer-' . get_the_ID() . '-' . ( $index + 1 );
						?>
						<article class="product-extra__faq-item<?php echo $is_active ? ' active' : ''; ?>" data-faq-item>
							<button class="product-extra__faq-question" id="<?php echo esc_attr( $question_id ); ?>" type="button" data-faq-trigger aria-controls="<?php echo esc_attr( $answer_id ); ?>" aria-expanded="<?php echo $is_active ? 'true' : 'false'; ?>">
								<span class="product-extra__faq-question-text"><?php echo esc_html( $question ); ?></span>
								<span class="product-extra__faq-icon" aria-hidden="true"><?php echo $is_active ? '−' : '+'; ?></span>
							</button>
							<div class="product-extra__faq-answer" id="<?php echo esc_attr( $answer_id ); ?>" role="region" aria-labelledby="<?php echo esc_attr( $question_id ); ?>" aria-hidden="<?php echo $is_active ? 'false' : 'true'; ?>" data-faq-content>
								<div class="product-extra__faq-answer-inner"><?php echo wp_kses_post( $answer ); ?></div>
							</div>
						</article>
					<?php endforeach; ?>
				</div>
			</section>
		<?php endif; ?>

		<aside class="faq-page__help">
			<h2>Нужна помощь?</h2>
			<p>Посмотрите ответы на частые вопросы или напишите в поддержку.</p>
			<div><a class="faq-page__help-button" href="#">Вопросы и ответы</a><a href="https://t.me/itsoft_support" target="_blank" rel="noopener">Написать в Telegram ↗</a></div>
		</aside>
	</div>
</main>

<?php get_footer(); ?>
