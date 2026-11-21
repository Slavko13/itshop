<?php
/** Returns and exchanges information page. */
get_header();
?>
<main class="info-paper info-paper--returns">
	<div class="grid-container info-paper__shell">
		<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( function_exists( 'kama_breadcrumbs' ) ) : ?><?php kama_breadcrumbs( ' ' ); ?><?php endif; ?>
		</nav>
		<header class="info-paper__intro">
			<h1><?php the_title(); ?></h1>
			<p><?php esc_html_e( 'Условия магазина для лицензионных ключей и дистрибутивов. Каждое обращение мы рассматриваем индивидуально.', 'itsoft' ); ?></p>
		</header>
		<div class="returns-paper__conditions">
			<section class="returns-paper__card">
				<h2><?php esc_html_e( 'Условия полного возврата', 'itsoft' ); ?></h2>
				<ul class="returns-paper__yes">
					<li><?php esc_html_e( 'Вы ещё не активировали и не использовали лицензионный ключ.', 'itsoft' ); ?></li>
					<li><?php esc_html_e( 'Вы обратились за возвратом в течение 14 дней с момента покупки.', 'itsoft' ); ?></li>
					<li><?php esc_html_e( 'Программа несовместима с вашей системой по техническим характеристикам.', 'itsoft' ); ?></li>
				</ul>
			</section>
			<section class="returns-paper__card">
				<h2><?php esc_html_e( 'Когда магазин не оформляет возврат', 'itsoft' ); ?></h2>
				<ul class="returns-paper__no">
					<li><?php esc_html_e( 'Лицензионный ключ уже активирован или использован.', 'itsoft' ); ?></li>
					<li><?php esc_html_e( 'Дистрибутив скачан и установлен.', 'itsoft' ); ?></li>
					<li><?php esc_html_e( 'Товар приобретён по специальной акции или с индивидуальной скидкой более 30%.', 'itsoft' ); ?></li>
				</ul>
			</section>
		</div>
		<div class="returns-paper__action-row">
			<section class="returns-paper__process">
				<h2><?php esc_html_e( 'Как оформить обмен или возврат', 'itsoft' ); ?></h2>
				<ol>
					<li><span>01</span><p><?php esc_html_e( 'Напишите в онлайн-чат магазина или на support@itsoft.ru.', 'itsoft' ); ?></p></li>
					<li><span>02</span><p><?php esc_html_e( 'Укажите номер заказа и причину обращения. Уточните, хотите ли вы обменять товар или вернуть деньги.', 'itsoft' ); ?></p></li>
					<li><span>03</span><p><?php esc_html_e( 'Дождитесь ответа менеджера. Обычно проверка обращения занимает 1–2 часа.', 'itsoft' ); ?></p></li>
					<li><span>04</span><p><?php esc_html_e( 'Если возврат одобрен, деньги поступят на карту или электронный кошелёк в течение 3–5 рабочих дней.', 'itsoft' ); ?></p></li>
				</ol>
			</section>
			<aside class="returns-paper__help">
				<span aria-hidden="true">▤</span>
				<h2><?php esc_html_e( 'Нужна помощь?', 'itsoft' ); ?></h2>
				<p><?php esc_html_e( 'Если ключ не активируется, опишите, на каком шаге возникла ошибка. Специалист поможет с активацией или подскажет, как оформить обращение.', 'itsoft' ); ?></p>
				<div><a href="mailto:support@itsoft.ru"><?php esc_html_e( 'Написать на почту', 'itsoft' ); ?></a><a href="https://t.me/itsoft_support" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Написать в Telegram', 'itsoft' ); ?></a></div>
			</aside>
		</div>
		<section class="returns-paper__guarantee">
			<h2><?php esc_html_e( 'Гарантия на ключи', 'itsoft' ); ?></h2>
			<p><?php esc_html_e( 'Магазин предоставляет гарантию на каждый лицензионный ключ и работает с проверенными поставщиками. Специалисты технической поддержки помогают с установкой и активацией круглосуточно.', 'itsoft' ); ?></p>
		</section>
	</div>
</main>
<?php get_footer(); ?>
