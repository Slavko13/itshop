<?php
/** Help panel shared by desktop navigation and the mobile catalog. */
defined( 'ABSPATH' ) || exit;

$is_mobile = ! empty( $args['mobile'] );
$panel_id  = $is_mobile ? 'itsoft-mobile-help' : 'itsoft-desktop-help';
$links     = array(
	array( '/articles/', __( 'Статьи и инструкции', 'itsoft' ), __( 'Выбор, установка и активация', 'itsoft' ), __( 'Советы по выбору и активации', 'itsoft' ) ),
	array( '/faq/', __( 'Вопросы и ответы', 'itsoft' ), __( 'О ключах, заказах и использовании', 'itsoft' ), __( 'О покупке, лицензиях и гарантии', 'itsoft' ) ),
	array( '/obmen-i-vozvrat/', __( 'Обмен и возврат', 'itsoft' ), __( 'Условия и порядок обращения', 'itsoft' ) ),
);
?>
<div class="header-help__menu<?php echo $is_mobile ? ' header-help__menu--mobile' : ''; ?>" id="<?php echo esc_attr( $panel_id ); ?>">
	<p class="header-help__title"><?php esc_html_e( 'Помощь покупателю', 'itsoft' ); ?></p>
	<button class="header-help__close" type="button" aria-label="<?php esc_attr_e( 'Закрыть помощь', 'itsoft' ); ?>" <?php echo $is_mobile ? 'data-catalog-close' : ''; ?>>
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
	</button>
	<ul class="header-help__links">
		<?php foreach ( $links as $link ) : ?>
			<li><a href="<?php echo esc_url( home_url( $link[0] ) ); ?>">
				<span><?php echo esc_html( $link[1] ); ?></span>
				<small><?php echo esc_html( $is_mobile ? ( $link[3] ?? $link[2] ) : $link[2] ); ?></small>
				<span class="header-help__arrow" aria-hidden="true">›</span>
			</a></li>
		<?php endforeach; ?>
	</ul>
	<a class="header-help__support" href="https://t.me/itsoft_help" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Написать в поддержку', 'itsoft' ); ?> <span aria-hidden="true">↗</span></a>
</div>
