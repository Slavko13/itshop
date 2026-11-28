<?php
/** How to buy information page. */
get_header();
?>
<main class="info-paper info-paper--how">
	<div class="grid-container info-paper__shell">
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
		</nav>
		<header class="info-paper__intro">
			<h1><?php esc_html_e( 'Как купить', 'itsoft' ); ?></h1>
			<p><?php esc_html_e( 'От выбора программы до получения ключа', 'itsoft' ); ?><span class="how-paper__intro-delivery"> <?php esc_html_e( 'на e-mail', 'itsoft' ); ?></span>.</p>
		</header>
		<section class="how-paper__steps" aria-label="<?php esc_attr_e( 'Этапы покупки', 'itsoft' ); ?>">
			<article class="how-paper__step">
				<span><?php esc_html_e( 'Шаг 1', 'itsoft' ); ?></span>
				<h2><?php esc_html_e( 'Выберите лицензию', 'itsoft' ); ?></h2>
				<p><?php esc_html_e( 'Найдите программу и проверьте редакцию, систему и количество устройств.', 'itsoft' ); ?></p>
				<a href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>"><?php esc_html_e( 'Открыть каталог →', 'itsoft' ); ?></a>
			</article>
			<article class="how-paper__step">
				<span><?php esc_html_e( 'Шаг 2', 'itsoft' ); ?></span>
				<h2><?php esc_html_e( 'Оформите и оплатите', 'itsoft' ); ?></h2>
				<p><?php esc_html_e( 'Укажите актуальный e-mail и проверьте состав заказа перед оплатой.', 'itsoft' ); ?></p>
				<a href="<?php echo esc_url( wc_get_cart_url() ); ?>"><?php esc_html_e( 'Перейти в корзину →', 'itsoft' ); ?></a>
			</article>
			<article class="how-paper__step">
				<span><?php esc_html_e( 'Шаг 3', 'itsoft' ); ?></span>
				<h2><?php esc_html_e( 'Получите и активируйте', 'itsoft' ); ?></h2>
				<p><?php esc_html_e( 'После подтверждения оплаты ключ придёт на e-mail. Установщик доступен в разделе загрузок.', 'itsoft' ); ?></p>
				<a href="<?php echo esc_url( home_url( '/download/' ) ); ?>"><?php esc_html_e( 'Скачать программу →', 'itsoft' ); ?></a>
			</article>
		</section>
		<section class="how-paper__help">
			<h2><?php esc_html_e( 'Нужна помощь?', 'itsoft' ); ?></h2>
			<p><?php esc_html_e( 'Посмотрите ответы на частые вопросы или напишите в поддержку.', 'itsoft' ); ?></p>
			<div>
				<a class="how-paper__help-button how-paper__help-button--primary" href="mailto:support@itsoft.ru"><?php esc_html_e( 'Написать на почту', 'itsoft' ); ?></a>
				<a class="how-paper__help-button" href="https://t.me/itsoft_support" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Написать в Telegram', 'itsoft' ); ?></a>
				<a href="<?php echo esc_url( home_url( '/faq/' ) ); ?>"><?php esc_html_e( 'Вопросы и ответы →', 'itsoft' ); ?></a>
			</div>
		</section>
	</div>
</main>
<?php get_footer(); ?>
