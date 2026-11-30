<footer class="footer" id="site-footer">

    <div class="footer__main">
        <div class="grid-container footer__grid">
            <div class="footer__col footer__col_info">
                <a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="logo footer__logo">
                    <?php get_template_part( 'template-parts/brand-logo', null, array( 'variant' => 'light' ) ); ?>
                </a>

                <p class="footer__description">Ключи для Windows, Office<br class="footer__description-break"> и других программ</p>

                <div class="footer__contacts">
                    <a href="tel:+79934796500" class="footer__tel">+7 993 479 6500</a>
                    <a href="https://t.me/itsoft_help" class="footer__telegram" target="_blank" rel="noopener">Написать в Telegram <span class="footer__telegram-arrow" aria-hidden="true"></span></a>
                </div>

                <div class="footer__work work">
                    <div class="work__item">Будни: 11:00–18:00 · Выходные: 11:00–16:00</div>
                </div>
            </div>

            <?php
            $footer_menus = [
                'catalog' => [
                    'title' => 'Каталог',
                    'items' => [
                        [ 'Microsoft Windows', '/product-category/microsoft-windows/' ],
                        [ 'Microsoft Office', '/product-category/microsoft-office/' ],
                        [ 'Microsoft Project', '/product-category/microsoft-project/' ],
                        [ 'Microsoft Visio', '/product-category/microsoft-visio/' ],
                        [ 'Windows Server', '/product-category/windows-server/' ],
                        [ 'Windows Server RDS', '/product-category/windows-server-rds/' ],
                    ],
                ],
                'help' => [
                    'title' => 'Помощь покупателю',
                    'items' => [
                        [ 'Как купить', '/how-to-buy/' ],
                        [ 'Скачать программы', '/download/' ],
                        [ 'Вопросы и ответы', '/faq/' ],
                        [ 'Обмен и возврат', '/obmen-i-vozvrat/' ],
                    ],
                ],
                'information' => [
                    'title' => 'Информация',
                    'items' => [
                        [ 'Отзывы', '/reviews/' ],
                        [ 'Полезные статьи', '/articles/' ],
                    ],
                ],
            ];
            ?>

            <?php foreach ( $footer_menus as $section => $footer_menu ) : ?>
                <div class="footer__col footer__col--<?php echo esc_attr( $section ); ?>">
                    <nav class="extra-nav" aria-label="<?php echo esc_attr( $footer_menu['title'] ); ?>">
                        <div class="extra-nav__title"><?php echo esc_html( $footer_menu['title'] ); ?></div>
                        <ul class="extra-nav__list">
                            <?php foreach ( $footer_menu['items'] as $footer_item ) : ?>
                                <li class="extra-nav__item">
                                    <a class="extra-nav__link" href="<?php echo esc_url( home_url( $footer_item[1] ) ); ?>">
                                        <?php echo esc_html( $footer_item[0] ); ?>
                                    </a>
                                </li>
                            <?php endforeach; ?>
                        </ul>
                    </nav>
                </div>
            <?php endforeach; ?>
        </div>
    </div>

    <div class="footer__bar">
        <div class="grid-container footer__bar-inner">
            <div class="footer__copyright">
                © <?php echo esc_html( wp_date( 'Y' ) ); ?> Айтисофт
            </div>

            <nav class="footer__docs docs" aria-label="<?php esc_attr_e( 'Документы', 'itsoft' ); ?>">
                <ul class="docs__list">
                    <li class="docs__item"><a class="docs__link" href="<?php echo esc_url( home_url( '/terms/' ) ); ?>"><?php esc_html_e( 'Пользовательское соглашение', 'itsoft' ); ?></a></li>
                    <li class="docs__item"><a class="docs__link" href="<?php echo esc_url( home_url( '/privacy/' ) ); ?>">Политика конфиденциальности</a></li>
                    <li class="docs__item"><a class="docs__link" href="<?php echo esc_url( home_url( '/offer/' ) ); ?>">Оферта</a></li>
                </ul>
            </nav>

            <a class="footer__developer" href="https://dualweb.ru/" target="_blank" rel="noopener external">
                <span>Разработка сайта</span>
                <strong>DUALWEB</strong>
            </a>
        </div>
    </div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
