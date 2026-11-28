<?php get_header(); ?>
    <div class="grid-container">
        <div class="home-main">

            <?php get_template_part( 'template-parts/shop-categories' ); ?>

            <?php get_template_part( 'template-parts/popular-products' ); ?>

            <?php get_template_part( 'template-parts/useful-articles' ); ?>
        </div>
        <div class="home-store-note" aria-labelledby="home-store-note-title">
            <h2 id="home-store-note-title"><?php esc_html_e( 'Ключи для Windows, Office и других программ', 'itsoft' ); ?></h2>
            <p>
                <span class="home-store-note__desktop"><?php esc_html_e( 'В Айтисофт вы можете выбрать ключи активации Windows, Microsoft Office, Project, Visio и серверных продуктов Microsoft. Совместимость, редакция и условия использования указаны в карточке каждого товара.', 'itsoft' ); ?></span>
                <span class="home-store-note__mobile"><?php esc_html_e( 'В Айтисофт можно выбрать ключи для программ Microsoft. Цифровая лицензия приходит на e-mail после оплаты.', 'itsoft' ); ?></span>
            </p>
        </div>
    </div>
<?php get_footer(); ?>
