<nav class="catalog__nav" id="itsoft-catalog-navigation" aria-label="Каталог товаров">
    <?php
    // Keep the sidebar order while exposing the SQL Server archive shown in the header design.
    $category_nodes = function_exists( 'itsoft_get_catalog_category_tree' )
        ? itsoft_get_catalog_category_tree()
        : array();
    $sql_server = get_term_by( 'slug', 'microsoft-sql-server', 'product_cat' );
    if ( $sql_server instanceof WP_Term && ! in_array( $sql_server->term_id, array_column( array_column( $category_nodes, 'term' ), 'term_id' ), true ) ) {
        $category_nodes[] = array( 'term' => $sql_server, 'children' => array() );
    }
    $microsoft_365 = get_term_by( 'slug', 'microsoft-365', 'product_cat' );

    $flatten_children = static function ( array $nodes, int $depth = 0 ) use ( &$flatten_children ) : array {
        $items = array();

        foreach ( $nodes as $node ) {
            if ( empty( $node['term'] ) || ! $node['term'] instanceof WP_Term ) {
                continue;
            }

            $items[] = array(
                'term'  => $node['term'],
                'depth' => $depth,
            );

            if ( ! empty( $node['children'] ) ) {
                $items = array_merge( $items, $flatten_children( $node['children'], $depth + 1 ) );
            }
        }

        return $items;
    };
    ?>

    <!-- Mobile Header (Visible only on mobile) -->
    <div class="catalog-nav__mobile-header">
        <button class="catalog-nav__mobile-close" type="button" aria-label="Закрыть каталог" data-catalog-close>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 30L30 10M10 10L30 30" stroke="#4B2FD7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
        </button>
        <a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="logo catalog-nav__mobile-logo">
            <?php get_template_part( 'template-parts/brand-logo' ); ?>
        </a>
        <div class="catalog-nav__mobile-actions">
            <button class="catalog-nav__mobile-search-btn search__mobile-button" type="button" aria-label="Search">
                <svg width="25" height="25" viewBox="0 0 25 25" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.5 22.5L16.7258 16.7258M16.7258 16.7258C18.2886 15.163 19.1666 13.0434 19.1666 10.8333C19.1666 8.62316 18.2886 6.50356 16.7258 4.94076C15.163 3.37797 13.0434 2.5 10.8333 2.5C8.62316 2.5 6.50356 3.37797 4.94076 4.94076C3.37797 6.50356 2.5 8.62316 2.5 10.8333C2.5 13.0434 3.37797 15.163 4.94076 16.7258C6.50356 18.2886 8.62316 19.1666 10.8333 19.1666C13.0434 19.1666 15.163 18.2886 16.7258 16.7258Z" stroke="#4B2FD7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
            </button>
            <a href="<?php echo wc_get_cart_url(); ?>" class="catalog-nav__mobile-cart-btn" aria-label="Cart">
                <span class="catalog-nav__mobile-cart-icon">
                    <svg width="25" height="25" viewBox="0 0 25 25" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M2.34375 3.125H3.7875C4.31875 3.125 4.78229 3.48229 4.91979 3.99479L5.31875 5.49167M5.31875 5.49167C11.1215 5.32905 16.9187 5.97412 22.5438 7.40833C21.6854 9.96458 20.6656 12.4479 19.4979 14.8437H7.8125M5.31875 5.49167L7.8125 14.8437M7.8125 14.8437C6.9837 14.8437 6.18884 15.173 5.60279 15.759C5.01674 16.3451 4.6875 17.1399 4.6875 17.9687H21.0938M6.25 21.0937C6.25 21.3009 6.16769 21.4997 6.02118 21.6462C5.87466 21.7927 5.67595 21.875 5.46875 21.875C5.26155 21.875 5.06284 21.7927 4.91632 21.6462C4.76981 21.4997 4.6875 21.3009 4.6875 21.0937C4.6875 20.8865 4.76981 20.6878 4.91632 20.5413C5.06284 20.3948 5.26155 20.3125 5.46875 20.3125C5.67595 20.3125 5.87466 20.3948 6.02118 20.5413C6.16769 20.6878 6.25 20.8865 6.25 21.0937ZM19.5313 21.0937C19.5313 21.3009 19.4489 21.4997 19.3024 21.6462C19.1559 21.7927 18.9572 21.875 18.75 21.875C18.5428 21.875 18.3441 21.7927 18.1976 21.6462C18.0511 21.4997 17.9688 21.3009 17.9688 21.0937C17.9688 20.8865 18.0511 20.6878 18.1976 20.5413C18.3441 20.3948 18.5428 20.3125 18.75 20.3125C18.9572 20.3125 19.1559 20.3948 19.3024 20.5413C19.4489 20.6878 19.5313 20.8865 19.5313 21.0937Z" stroke="#4B2FD7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span class="catalog-nav__mobile-cart-count user-nav__cart-count" <?php echo WC()->cart->get_cart_contents_count() === 0 ? 'hidden' : ''; ?>>
                        <?php echo WC()->cart->get_cart_contents_count(); ?>
                    </span>
                </span>
            </a>
        </div>

        <!-- Mobile Menu Search Form -->
        <form class="catalog-nav__search" action="<?php echo esc_url( home_url( '/' ) ); ?>">
            <div class="catalog-nav__search-inner">
                <button type="button" class="catalog-nav__search-close">
                    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13.2083 25L8 20M8 20L13.2083 15M8 20H33" stroke="#4B2FD7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </button>
                <input type="search" name="s" class="catalog-nav__search-input" placeholder="<?php echo esc_attr( itsoft_get_search_placeholder_text() ); ?>">
                <button type="submit" class="catalog-nav__search-submit" aria-label="Найти">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M16.4997 16.5L12.1688 12.1692M12.1688 12.1692C13.341 10.997 13.9995 9.40725 13.9995 7.74958C13.9995 6.09192 13.341 4.50215 12.1688 3.33C10.9967 2.15785 9.40692 1.49935 7.74926 1.49935C6.09159 1.49935 4.50182 2.15785 3.32967 3.33C2.15753 4.50215 1.49902 6.09192 1.49902 7.74958C1.49902 9.40725 2.15753 10.997 3.32967 12.1692C4.50182 13.3413 6.09159 13.9998 7.74926 13.9998C9.40692 13.9998 10.9967 13.3413 12.1688 12.1692Z" stroke="#8A92A5" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </button>
            </div>
        </form>
    </div>

    <div class="catalog-nav__mobile-language">
        <span class="catalog-nav__mobile-language-label"><?php esc_html_e( 'Язык сайта', 'itsoft' ); ?></span>
        <?php get_template_part( 'template-parts/header/lang-switcher' ); ?>
    </div>

	<nav class="catalog-nav__mobile-utility" aria-label="<?php esc_attr_e( 'Быстрые ссылки', 'itsoft' ); ?>">
		<a href="<?php echo esc_url( home_url( '/how-to-buy/' ) ); ?>"><?php esc_html_e( 'Как купить', 'itsoft' ); ?></a>
		<a href="<?php echo esc_url( home_url( '/download/' ) ); ?>"><?php esc_html_e( 'Скачать программы', 'itsoft' ); ?></a>
		<a href="<?php echo esc_url( home_url( '/reviews/' ) ); ?>"><?php esc_html_e( 'Отзывы', 'itsoft' ); ?></a>
		<button class="catalog-nav__help-toggle" type="button" aria-controls="itsoft-mobile-help" aria-expanded="false"><?php esc_html_e( 'Помощь', 'itsoft' ); ?></button>
	</nav>
	<?php get_template_part( 'template-parts/header/help-menu', null, array( 'mobile' => true ) ); ?>

    <div class="catalog-nav__layout">
		<div class="catalog-nav__mobile-title"><h2><?php esc_html_e( 'Каталог программ', 'itsoft' ); ?></h2></div>
        <button class="catalog-nav__close" type="button" aria-label="Закрыть каталог" data-catalog-close>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M6 18L18 6M6 6L18 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
        </button>
        <?php if ( ! empty( $category_nodes ) ) : ?>
            <ul class="catalog-nav__parents">
                <?php foreach ( $category_nodes as $category_node ) :
                    $category    = $category_node['term'];
                    $category_url = get_term_link( $category );
                    if ( is_wp_error( $category_url ) ) {
                        continue;
                    }
                    $children    = $flatten_children( $category_node['children'] ?? array() );
                    if ( 'microsoft-office' === $category->slug && $microsoft_365 instanceof WP_Term && ! in_array( $microsoft_365, array_column( $children, 'term' ) ) ) {
                        $children[] = array( 'term' => $microsoft_365, 'depth' => 0 );
                    }
                    $has_children = ! empty( $children );
                ?>
                    <li class="catalog-nav__parent-item <?php echo $has_children ? 'has-children' : ''; ?>">
                        <div class="catalog-nav__parent-row">
                            <a href="<?php echo esc_url( $category_url ); ?>" class="catalog-nav__parent-link">
                                <span class="catalog-nav__parent-text"><?php echo esc_html($category->name); ?></span>
                                <?php if ( ! $has_children ) : ?>
                                    <span class="catalog-nav__leaf-arrow" aria-hidden="true">›</span>
                                <?php endif; ?>
                            </a>
                            <?php if ($has_children) : ?>
                                <button
                                    class="catalog-nav__toggle-btn"
                                    type="button"
                                    aria-label="<?php echo esc_attr( sprintf( 'Показать подкатегории: %s', $category->name ) ); ?>"
                                    aria-expanded="false"
                                >
                                    <svg width="6" height="10" viewBox="0 0 6 10" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                                        <path d="M1 1L4.5 5L1 9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </button>
                            <?php endif; ?>
                        </div>

                        <?php if ($has_children) : ?>
                            <div class="catalog-nav__children-panel">
								<button class="catalog-nav__mobile-back" type="button">← <?php esc_html_e( 'Каталог программ', 'itsoft' ); ?></button>
                                <div class="catalog-nav__children-title">
                                    <?php echo esc_html($category->name); ?>
                                </div>
								<p class="catalog-nav__children-copy"><?php esc_html_e( 'Выберите версию или посмотрите все продукты.', 'itsoft' ); ?></p>
                                <ul class="catalog-nav__children-list">
                                    <?php foreach ( $children as $child_node ) :
                                        $child      = $child_node['term'];
                                        $child_link = get_term_link( $child );
                                        if ( is_wp_error( $child_link ) ) {
                                            continue;
                                        }
                                    ?>
                                        <li class="catalog-nav__child-item catalog-nav__child-item--depth-<?php echo esc_attr( $child_node['depth'] ); ?>">
                                            <a href="<?php echo esc_url( $child_link ); ?>" class="catalog-nav__child-link">
												<?php echo esc_html( str_replace( 'MacOS', 'macOS', $child->name ) ); ?>
                                            </a>
                                        </li>
                                    <?php endforeach; ?>
									<li class="catalog-nav__child-item catalog-nav__child-item--all"><a href="<?php echo esc_url( $category_url ); ?>" class="catalog-nav__child-link"><?php printf( esc_html__( 'Все продукты %s', 'itsoft' ), esc_html( $category->name ) ); ?></a></li>
                                </ul>
                            </div>
                        <?php endif; ?>
                    </li>
                <?php endforeach; ?>
                <li class="catalog-nav__all-item">
                    <a class="catalog-nav__all-link" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>">
                        <?php esc_html_e( 'Весь каталог', 'itsoft' ); ?> <span aria-hidden="true">→</span>
                    </a>
                </li>
            </ul>
        <?php endif; ?>
        <div class="catalog-nav__footer">
        <?php if ( ! is_user_logged_in() ) : ?>
            <div class="catalog-nav__login-text">
                Войдите чтобы видеть покупки, оставлять коментарии, и иметь доступ к скидкам
            </div>
        <?php endif; ?>

        <a class="catalog-nav__account-link" href="<?php echo esc_url( wc_get_page_permalink( 'myaccount' ) ); ?>">
            <?php echo is_user_logged_in() ? 'Личный кабинет' : 'Войти'; ?>
        </a>
        <div class="catalog-nav__footer-divider"></div>

        <nav class="catalog-nav__footer-nav">
            <div class="catalog-nav__footer-title">О магазине</div>
            <ul class="catalog-nav__footer-list">
                <li class="catalog-nav__footer-item"><a class="catalog-nav__footer-link" href="<?php echo esc_url( home_url( '/reviews/' ) ); ?>">Отзывы</a></li>
                <li class="catalog-nav__footer-item"><a class="catalog-nav__footer-link" href="<?php echo esc_url( home_url( '/articles/' ) ); ?>">Статьи</a></li>
                <li class="catalog-nav__footer-item"><a class="catalog-nav__footer-link" href="<?php echo esc_url( home_url( '/download/' ) ); ?>">Скачать программы</a></li>
                <li class="catalog-nav__footer-item"><a class="catalog-nav__footer-link" href="<?php echo esc_url( home_url( '/faq/' ) ); ?>">Ответы на вопросы</a></li>
            </ul>
        </nav>

        <div class="laicos catalog-nav__footer-laicos">
            <a href="tel:+79934796500" class="laicos__link" aria-label="Phone">
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="30" height="30" rx="5" fill="#6C4CFF" />
                    <path d="M16.8462 13.1538V9.46154M16.8462 13.1538H20.5385M16.8462 13.1538L21.7692 8.23077M19.3077 23C12.5106 23 7 17.4894 7 10.6923V8.84615C7 8.35652 7.1945 7.88695 7.54073 7.54073C7.88695 7.1945 8.35652 7 8.84615 7H9.9719C10.3953 7 10.7645 7.288 10.8671 7.69908L11.7746 11.3282C11.8648 11.6892 11.7303 12.0683 11.4324 12.2907L10.3715 13.0866C10.2196 13.1965 10.1073 13.3525 10.0511 13.5313C9.99494 13.7102 9.99795 13.9024 10.0597 14.0794C10.5535 15.4227 11.3335 16.6425 12.3455 17.6545C13.3575 18.6665 14.5773 19.4465 15.9206 19.9403C16.2825 20.0732 16.6821 19.937 16.9134 19.6285L17.7093 18.5676C17.8183 18.4222 17.9677 18.3121 18.1389 18.2513C18.3101 18.1904 18.4955 18.1814 18.6718 18.2254L22.3009 19.1329C22.7112 19.2355 23 19.6047 23 20.0281V21.1538C23 21.6435 22.8055 22.1131 22.4593 22.4593C22.1131 22.8055 21.6435 23 21.1538 23H19.3077Z" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
            </a>
            <a href="https://t.me/itsoft_help" class="laicos__link" target="_blank" rel="noopener" aria-label="Telegram">
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="30" height="30" rx="5" fill="#6C4CFF" />
                    <path d="M25.1543 3.98724C24.8292 4.00158 24.5264 4.09627 24.2598 4.20404C24.01 4.3045 23.0558 4.71378 21.5527 5.35834C20.0484 6.00346 18.0565 6.85865 15.9316 7.7724C11.682 9.5999 6.90421 11.657 4.45703 12.7099C4.36501 12.7495 4.04392 12.8521 3.70312 13.1181C3.36233 13.3842 3 13.9355 3 14.5497C3 15.0451 3.23607 15.5372 3.5332 15.831C3.83034 16.1248 4.14475 16.2699 4.41406 16.3798C5.39123 16.7785 8.42185 18.0187 8.99414 18.2529C9.19555 18.8699 10.2925 22.2254 10.5469 23.0478C10.7146 23.5905 10.8742 23.9304 11.082 24.2001C11.1859 24.335 11.3067 24.4532 11.4531 24.5458C11.5116 24.5829 11.5758 24.6114 11.6406 24.6376L11.6445 24.6396C11.6595 24.6456 11.6723 24.6558 11.6875 24.6611C11.7161 24.6711 11.7352 24.6723 11.7734 24.6806C11.9258 24.7298 12.0795 24.7607 12.2168 24.7607C12.802 24.7607 13.1602 24.4384 13.1602 24.4384L13.1816 24.4228L16.1914 21.8193L19.8418 25.2724C19.8932 25.3451 20.3725 26.0029 21.4297 26.0029C22.0574 26.0029 22.5553 25.6879 22.875 25.3525C23.1947 25.0171 23.3938 24.6647 23.4785 24.2216V24.2197C23.5577 23.801 26.9219 6.53021 26.9219 6.53021L26.916 6.55365C27.0145 6.10414 27.0403 5.68551 26.9316 5.2724C26.823 4.85929 26.5366 4.46376 26.1816 4.25092C25.8267 4.03812 25.4794 3.9729 25.1543 3.98724ZM24.9668 6.07709C24.962 6.10627 24.9704 6.0916 24.9629 6.12591L24.9609 6.13763L24.959 6.14935C24.959 6.14935 21.6365 23.1992 21.5137 23.8486C21.5227 23.7995 21.4816 23.897 21.4395 23.956C21.3799 23.9149 21.2578 23.8622 21.2578 23.8622L21.2383 23.8408L16.252 19.124L12.7266 22.1708L13.7754 17.9716C13.7754 17.9716 20.3316 11.185 20.7266 10.79C21.0446 10.474 21.1113 10.3638 21.1113 10.2548C21.1113 10.1088 21.0352 10.0029 20.8652 10.0029C20.7122 10.0029 20.5065 10.1516 20.3965 10.2216C18.9634 11.1352 12.6718 14.802 9.85156 16.4423C9.40338 16.2589 6.28966 14.9843 5.23437 14.5536C5.24236 14.5501 5.23973 14.5514 5.24805 14.5478C7.69587 13.4947 12.4716 11.4375 16.7207 9.61029C18.8452 8.69667 20.8387 7.84083 22.3418 7.19623C23.8218 6.56155 24.8501 6.12476 24.9668 6.07709Z" fill="white" />
                </svg>
            </a>
        </div>

        <div class="catalog-nav__footer-contacts">
            <a class="catalog-nav__footer-tel" href="tel:+79934796500">+7 993 479 6500</a>
            <div class="catalog-nav__footer-work">По будням с 11:00 до 18:00</div>
            <div class="catalog-nav__footer-work">По выходным с 11:00 до 16:00</div>
        </div>
    </div>
    </div>

    

    <style>
        /* Base Styles (Desktop First) */
        .catalog-nav__layout {
            display: flex;
            background: #fff;
            border-radius: 20px;
            overflow: visible;
            position: relative;
            min-height: 400px;
            overflow-x: hidden;
        }

        /* Mobile Header - Hidden on Desktop */
        .catalog-nav__mobile-header {
            display: none;
        }

        .catalog-nav__close {
            position: absolute;
            z-index: 6;
            top: 14px;
            right: 14px;
            display: grid;
            width: 44px;
            height: 44px;
            padding: 0;
            border: 1px solid #e1dcff;
            border-radius: 12px;
            background: #fff;
            color: var(--main-perple, #6c4cff);
            cursor: pointer;
            place-items: center;
            transition: border-color .2s ease, background-color .2s ease, color .2s ease;
        }

        .catalog-nav__close:hover,
        .catalog-nav__close:focus-visible {
            border-color: var(--main-perple, #6c4cff);
            background: #f2efff;
            color: var(--main-perple-hover, #4b2fd7);
            outline: none;
        }

        /* Column 1: Parents */
        .catalog-nav__parents {
            width: 33.333%;
            margin: 0;
            padding: 20px 0;
            list-style: none;
            border-right: 1px solid #eee;
            box-sizing: border-box;
            background: #fff;
            border-radius: 20px 0 0 20px;
        }

        .catalog-nav__parent-item {
            display: block;
        }

        .catalog-nav__parent-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0 20px;
            transition: background-color 0.2s;
            cursor: pointer;
            position: relative;
        }

        .catalog-nav__parent-link {
            text-decoration: none;
            color: #333;
            font-weight: 500;
            font-size: 16px;
            transition: color 0.2s;
            flex-grow: 1;
            padding: 16px 24px;
            position: relative;
        }

        .catalog-nav__toggle-btn {
            background: none;
            border: none;
            padding: 0 0 0 10px;
            display: flex;
            align-items: center;
            cursor: inherit;
            position: relative;
            right: auto;
            top: auto;
            width: 50px;
            min-height: 50px;
            cursor: pointer;
            z-index: 3;
        }

        /* Desktop Hover States */
        @media (min-width: 1025px) {
            .catalog-nav__parent-item:hover .catalog-nav__parent-row {
                background: #e5deff;
            }
            .catalog-nav__parent-item:hover .catalog-nav__parent-link {
                color: var(--main-perple, #6C4CFF);
            }

            /* Children Panel */
            .catalog-nav__children-panel {
                display: none;
                position: absolute;
                top: 0;
                left: 33.333%;
                width: 66.666%;
                height: 100%;
                background: #fff;
                padding: 30px 70px 30px 30px;
                box-sizing: border-box;
                border-radius: 0 20px 20px 0;
                overflow-y: auto;
            }

            .catalog-nav__parent-item.open .catalog-nav__parent-row {
                background: #e5deff;
            }

            .catalog-nav__parent-item.open .catalog-nav__parent-link {
                color: var(--main-perple, #6C4CFF);
            }

            .catalog-nav__parent-item.open .catalog-nav__children-panel {
                display: block;
            }

            .catalog-nav__toggle-btn svg {
                transition: transform 0.2s ease;
            }

            .catalog-nav__parent-item.open .catalog-nav__toggle-btn svg {
                transform: rotate(90deg);
            }
        }

        /* Children Grid */
        .catalog-nav__children-title {
            font-weight: 600;
            font-size: 30px;
            line-height: 1.2;
            color: #0C082C;
            margin-bottom: 20px;
            display: none; /* Hidden by default, shown on desktop */
        }

        @media (min-width: 1025px) {
            .catalog-nav__children-title {
                display: block;
            }
        }

        .catalog-nav__children-list {
            list-style: none;
            margin: 0;
            padding: 0;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px 30px;
            align-content: start;
        }

        .catalog-nav__child-link {
            text-decoration: none;
            color: #333;
            font-size: 15px;
            display: inline-block;
            transition: color 0.2s;
        }

        @media (hover: hover) {
            .catalog-nav__child-link:hover {
                color: var(--main-perple, #6C4CFF);
                text-decoration: underline;
                text-decoration-skip-ink: none;
                text-decoration-style: dotted;
            }
        }

        /* Mobile Styles (< 1024px) */
        @media (max-width: 1024px) {

            .catalog-nav__close {
                display: none;
            }

            .admin-bar .catalog__nav {
                /* padding-top: 32px;
                padding-bottom: 32px; */
            }
            .catalog__nav.active {
                position: fixed;
                top: 0;
                left: 0;
                right: auto !important; /* Override JS inline style */
                width: 100%;
                height: 100vh;
                background: #fff;
                z-index: 9999;
                display: flex !important;
                flex-direction: column;
                border-radius: 0;
                box-shadow: none;
                overflow: hidden;
            }

            .catalog-nav__mobile-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 33px 20px 27px 20px;
                border-bottom: 1px solid #d9d9d9;
                background: #fff;
                flex-shrink: 0;
                gap: 15px;
                position: relative; /* Ensure search form absolute positioning works relative to this */
            }

            /* Mobile Search Form Styles */
            .catalog-nav__search {
                display: none;
                position: absolute;
                inset: 0;
                background: #fff;
                z-index: 10;
                padding: 0 20px;
                align-items: center;
            }

            .catalog-nav__search.active {
                display: flex;
            }

            .catalog-nav__search-inner {
                display: flex;
                align-items: center;
                width: 100%;
                gap: 10px;
                border: 1px solid #f0f0f0;
                border-radius: 12px;
                padding: 5px 10px;
                height: 40px;
                box-sizing: border-box;
            }

            .catalog-nav__search-close {
                background: none;
                border: none;
                padding: 0;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #4B2FD7;
            }

            .catalog-nav__search-input {
                flex: 1;
                border: none;
                outline: none;
                font-size: 14px;
                color: #333;
            }

            .catalog-nav__search-submit {
                background: none;
                border: none;
                padding: 0;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .catalog-nav__mobile-close {
                background: none;
                border: none;
                width: 44px;
                height: 44px;
                padding: 2px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                order: 1;
            }

            .catalog-nav__mobile-logo {
                order: 2;
                margin-right: auto;
                display: flex;
                align-items: center;
            }
            
            .catalog-nav__mobile-logo img {
                height: 32px;
                width: auto;
            }

            .catalog-nav__mobile-logo .brand-logo {
                display: inline-flex;
            }

            .catalog-nav__mobile-logo .brand-logo__image {
                width: 150px;
                height: auto;
            }
            
            .catalog-nav__mobile-actions {
                display: flex;
                align-items: center;
                gap: 15px;
                order: 3;
            }
            
            .catalog-nav__mobile-cart-icon {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .catalog-nav__mobile-cart-count {
                /* Inherits styles from user-nav__cart-count mostly, but positioned relative to this icon */
                position: absolute;
                top: -6px;
                right: -10px;
            }

            .catalog-nav__layout {
                display: block;
                border-radius: 0;
                height: auto;
                flex-grow: 1;
                overflow-y: auto;
                min-height: 0;
            }

            .catalog-nav__parents {
                width: 100%;
                border: none;
                border-radius: 0;
            }

            .catalog-nav__parent-item {
                border-bottom: 1px solid #f5f5f5;
            }

            .catalog-nav__parent-row {
                background: #fff;
            }

            .catalog-nav__parent-link {
                position: relative;
            }

            /* Active/Open state for accordion */
            .catalog-nav__parent-item.open .catalog-nav__parent-row {
                background: #f9f9f9;
            }
            
            .catalog-nav__parent-item.open .catalog-nav__parent-link {
                color: var(--main-perple, #6C4CFF);
                background: #e5deff;
                border-radius: 12px;
            }

            /* Rotate arrow when open */
            .catalog-nav__toggle-btn svg {
                transition: transform 0.3s ease;
                transform: rotate(90deg); /* Default points right? SVG path suggests right. Rotate 90 to point down */
            }
            
            /* Adjust rotation if default SVG points right (looks like right >) */
            /* Open state: arrow points Up or Down? Usually Up for open accordion. */
            /* Let's assume default is Down (collapsed) and Up (open). But SVG is right. */
            /* Let's set default collapsed to rotate(90deg) [Down], and open to rotate(-90deg) [Up]? */
            /* Or collapsed: Right, Open: Down. */
            /* Screenshot shows Collapsed: Down. Open: Up. */
            /* So, default state needs to look Down. SVG is Right. */
            
            .catalog-nav__toggle-btn svg {
                 transform: rotate(90deg); /* Initial state: Down */
            }

            .catalog-nav__parent-item.open .catalog-nav__toggle-btn svg {
                transform: rotate(-90deg); /* Open state: Up */
            }

            /* Children Panel Mobile */
            .catalog-nav__children-panel {
                display: none; /* Hidden by default */
                position: static;
                width: 100%;
                height: auto;
                background: #f9f9f9;
                padding: 0 24px 20px 24px;
                border-radius: 0;
                border-top: none;
            }
            
            .catalog-nav__parent-item.open .catalog-nav__children-panel {
                display: block;
            }

            .catalog-nav__children-list {
                grid-template-columns: 1fr; /* Single column */
                gap: 12px;
                padding: 20px 0 0 40px;
            }
        }
        @media (max-width: 782px) {
            .admin-bar .catalog__nav {
                padding-top: 46px;
                padding-bottom: 46px;
            }
        }

		.catalog-nav__mobile-utility,
		.catalog-nav__mobile-title,
		.catalog-nav__mobile-back,
		.catalog-nav__children-copy,
		.catalog-nav__leaf-arrow {
			display: none;
		}

		@media (min-width: 1025px) {
			.catalog__nav.active {
				top: calc(100% - 9px);
				border: 1px solid #efedf4;
				border-radius: 20px;
				box-shadow: 0 20px 50px rgba(38, 29, 65, .16);
			}

			.catalog-nav__layout {
				min-height: 0;
				border-radius: inherit;
				background: #faf9fc;
			}

			.catalog-nav__parents {
				width: 270px;
				flex: 0 0 270px;
				padding: 46px 16px 22px;
				border-right: 0;
				border-radius: inherit;
				background: transparent;
			}

			.catalog-nav__parents::before {
				content: 'КАТАЛОГ ПРОГРАММ';
				position: absolute;
				top: 27px;
				left: 32px;
				color: #9a94a3;
				font-size: 10px;
				font-weight: 600;
				letter-spacing: .16em;
			}

			.catalog-nav__parent-row {
				min-height: 46px;
				padding: 0;
				border-radius: 10px;
			}

			.catalog-nav__parent-link {
				padding: 11px 16px;
				color: #17151f;
				font: 400 15px/24px Inter, system-ui, sans-serif;
			}

			.catalog-nav__parent-item.has-children .catalog-nav__parent-row {
				min-height: 50px;
				margin-bottom: 4px;
			}

			.catalog-nav__parent-item.has-children + .catalog-nav__parent-item:not(.has-children)::before {
				content: '';
				display: block;
				margin: 14px 16px;
				border-top: 1px solid #e8e3ee;
			}

			.catalog-nav__toggle-btn {
				width: 46px;
				min-width: 46px;
				min-height: 44px;
				justify-content: center;
				padding: 0;
				color: #9a94a3;
			}

			.catalog__nav:not(.has-open-branch) .catalog-nav__parent-item.is-default .catalog-nav__parent-row,
			.catalog-nav__parent-item.open .catalog-nav__parent-row {
				background: #f0eafb;
			}

			.catalog__nav:not(.has-open-branch) .catalog-nav__parent-item.is-default .catalog-nav__parent-link,
			.catalog__nav:not(.has-open-branch) .catalog-nav__parent-item.is-default .catalog-nav__toggle-btn,
			.catalog-nav__parent-item.open .catalog-nav__parent-link {
				color: #7045e8;
				font-weight: 600;
			}

			.catalog-nav__all-item {
				border-top: 1px solid #e6dff0;
			}

			.catalog-nav__all-link {
				display: flex;
				align-items: center;
				justify-content: space-between;
				min-height: 46px;
				padding-inline: 16px;
				color: #7045e8;
				font: 600 15px/22px Inter, system-ui, sans-serif;
				text-decoration: none;
			}

			.catalog-nav__children-panel {
				left: 270px;
				width: calc(100% - 270px);
				padding: 30px 30px 30px 32px;
				border-left: 0;
				border-radius: 0 18px 18px 0;
			}

			.catalog-nav__children-title {
				margin-bottom: 10px;
				color: #17151f;
				font: 600 24px/32px Inter, system-ui, sans-serif;
				letter-spacing: -.04em;
			}

			.catalog-nav__children-copy {
				display: block;
				margin: 0 0 30px;
				color: #8a8391;
				font: 400 14px/22px Inter, system-ui, sans-serif;
			}

			.catalog-nav__children-list {
				gap: 4px 26px;
			}

			.catalog-nav__child-item {
				display: flex;
				align-items: center;
				min-height: 44px;
				padding: 0;
			}

			.catalog-nav__child-link {
				color: #17151f;
				font: 400 15px/24px Inter, system-ui, sans-serif;
			}

			.catalog-nav__child-item--all {
				grid-column: 1 / -1;
				margin-top: 24px;
				padding-top: 18px;
				border-top: 1px solid #eeeaf3;
			}

			.catalog-nav__child-item--all .catalog-nav__child-link {
				color: #7045e8;
				font-size: 14px;
			}

			.catalog-nav__close {
				top: 24px;
				right: 22px;
				border-color: transparent;
				color: #93899f;
			}

			.catalog-nav__close svg {
				width: 16px;
				height: 16px;
			}

			.catalog__nav:not(.has-open-branch) .catalog-nav__close {
				display: none;
			}
		}

		@media (max-width: 1024px) {
			body.catalog-menu-open {
				overflow: hidden;
			}

			body.catalog-menu-open .header-main {
				border-bottom-color: #e5dcf8;
				background: #faf8fc;
			}

			body.catalog-menu-open .header-main__row.grid-container {
				padding-inline: 9px 11px;
			}

			body.catalog-menu-open .mobile-nav__burger {
				border-radius: 12px;
				background: #f1ecff;
			}

			body.catalog-menu-open .mobile-nav__burger path {
				stroke: #7045e8;
				stroke-width: 1.7;
			}

			body.catalog-menu-open .header-main__search .search__mobile-button,
			body.catalog-menu-open .header-main__user .user-nav__item {
				color: #211936;
			}

			.catalog__nav.active {
				top: 64px;
				height: calc(100dvh - 64px);
				padding: 24px 20px 36px;
				overflow-y: auto;
				background: #f8f7fa;
			}

			.admin-bar .catalog__nav.active {
				top: 96px;
				height: calc(100dvh - 96px);
				padding-top: 22px;
				padding-bottom: 32px;
			}

			.catalog-nav__mobile-header,
			.catalog-nav__mobile-language,
			.catalog-nav__footer {
				display: none;
			}

			.catalog-nav__mobile-utility {
				display: grid;
				grid-template-columns: repeat(2, minmax(0, 1fr));
				gap: 0 16px;
				margin-bottom: 18px;
			}

			.catalog-nav__mobile-utility a,
			.catalog-nav__help-toggle {
				color: #7045e8;
				padding-block: 11px;
				font: 550 14px/22px Inter, system-ui, sans-serif;
				text-decoration: none;
			}

			.catalog-nav__help-toggle {
				padding-inline: 0;
				border: 0;
				background: transparent;
				text-align: left;
				cursor: pointer;
			}

			.catalog__nav.has-open-branch .catalog-nav__mobile-utility,
			.catalog__nav.has-open-help .catalog-nav__mobile-utility,
			.catalog__nav.has-open-help .catalog-nav__layout {
				display: none;
			}

			.catalog-nav__layout {
				display: block;
				min-height: 0;
				height: auto;
				flex: 0 0 auto;
				overflow: visible;
				border-radius: 18px;
				background: #fff;
			}

			.catalog__nav.has-open-branch .catalog-nav__layout {
				overflow: hidden;
			}

			.catalog-nav__mobile-title {
				display: block;
				padding: 14px 58px 7px 14px;
			}

			.catalog-nav__mobile-title h2 {
				margin: 0;
				display: flex;
				align-items: center;
				min-height: 44px;
				color: #211936;
				font: 600 23px/35px Inter, system-ui, sans-serif;
			}

			.catalog-nav__close {
				display: grid;
				top: 14px;
				right: 14px;
				border: 0;
				background: transparent;
				box-shadow: none;
				color: #716a80;
			}

			.catalog-nav__parents {
				display: grid;
				gap: 7px;
				width: 100%;
				padding: 0 14px 14px;
				border-radius: 0 0 18px 18px;
			}

			.catalog-nav__parent-item {
				border: 0;
			}

			.catalog-nav__parent-item + .catalog-nav__parent-item {
				padding-top: 4px;
				border-top: 1px solid #e6e1eb;
			}

			.catalog-nav__parent-row {
				min-height: 44px;
				padding: 0;
			}

			.catalog-nav__parent-link {
				display: flex;
				align-items: center;
				justify-content: space-between;
				padding: 10px;
				color: #211936;
				font: 450 15px/24px Inter, system-ui, sans-serif;
			}

			.catalog-nav__leaf-arrow {
				display: inline;
				color: #7045e8;
				font: 600 18px/27px Inter, system-ui, sans-serif;
			}

			.catalog-nav__toggle-btn {
				width: 44px;
				min-height: 44px;
				justify-content: flex-end;
				padding: 0 10px 0 0;
				transform: none;
				color: #7045e8;
			}

			.catalog-nav__toggle-btn svg {
				display: none;
			}

			.catalog-nav__toggle-btn::after {
				content: '›';
				font: 600 18px/27px Inter, system-ui, sans-serif;
			}

			.catalog-nav__parent-item.is-default .catalog-nav__parent-row {
				border-radius: 8px;
				background: #f0eafb;
			}

			.catalog-nav__parent-item.is-default .catalog-nav__parent-link {
				color: #7045e8;
				font-weight: 600;
			}

			.catalog-nav__parents:has(.catalog-nav__parent-item.open) > .catalog-nav__parent-item:not(.open),
			.catalog-nav__parents:has(.catalog-nav__parent-item.open) > .catalog-nav__parent-item.open > .catalog-nav__parent-row,
			.catalog__nav.has-open-branch .catalog-nav__all-item,
			.catalog__nav.has-open-branch .catalog-nav__mobile-title {
				display: none;
			}

			.catalog-nav__parent-item.open {
				padding-top: 0;
				border: 0;
			}

			.catalog-nav__all-link {
				display: flex;
				align-items: center;
				justify-content: center;
				gap: 0;
				min-height: 44px;
				padding-inline: 17px;
				border-radius: 8px;
				background: #7045e8;
				color: #fff;
				font: 600 14px/21px Inter, system-ui, sans-serif;
				text-decoration: none;
			}

			.catalog-nav__all-link > span::before {
				content: '\00a0';
			}

			.catalog-nav__children-panel,
			.catalog-nav__parent-item.open .catalog-nav__children-panel {
				position: static;
				display: none;
				width: 100%;
				padding: 14px 0 0;
				background: transparent;
				border-radius: 0;
			}

			.catalog-nav__parent-item.open .catalog-nav__children-panel {
				display: block;
			}

			.catalog-nav__mobile-back {
				display: flex;
				width: fit-content;
				min-height: 21px;
				margin: 0 0 9px;
				padding: 0;
				border: 0;
				background: transparent;
				color: #7045e8;
				font: 550 14px/21px Inter, system-ui, sans-serif;
				cursor: pointer;
			}

			.catalog-nav__children-title {
				display: flex;
				min-height: 44px;
				align-items: center;
				margin: 0 44px 9px 0;
				color: #211936;
				font: 600 23px/35px Inter, system-ui, sans-serif;
			}

			.catalog__nav.has-open-branch .catalog-nav__close {
				top: 44px;
			}

			.catalog-nav__close svg {
				width: 20px;
				height: 20px;
			}

			.catalog-nav__children-copy {
				display: block;
				margin: 0 0 7px;
				color: #655e70;
				font: 400 15px/23px Inter, system-ui, sans-serif;
			}

			.catalog-nav__children-list {
				display: grid;
				gap: 7px;
				padding: 0;
			}

			.catalog-nav__child-item + .catalog-nav__child-item {
				padding-top: 4px;
				border-top: 1px solid #e6e1eb;
			}

			.catalog-nav__child-link {
				display: flex;
				min-height: 44px;
				padding: 0 10px !important;
				align-items: center;
				justify-content: space-between;
				color: #211936;
				font: 400 15px/23px Inter, system-ui, sans-serif;
			}

			.catalog-nav__child-link::after {
				content: '›';
				color: #7045e8;
				font: 600 18px/27px Inter, system-ui, sans-serif;
			}

			.catalog-nav__child-item--all .catalog-nav__child-link {
				color: #211936;
			}

			.catalog-nav__child-item--all .catalog-nav__child-link::after {
				content: '↗';
			}
		}
    </style>

    <script>
        document.addEventListener('DOMContentLoaded', function() {
            const nav = document.querySelector('.catalog__nav');
            if (!nav) return;
            const toggleBtns = nav.querySelectorAll('.catalog-nav__toggle-btn');
			const desktopHover = window.matchMedia('(min-width: 1025px) and (any-hover: hover)');

			const firstParent = nav ? nav.querySelector('.catalog-nav__parent-item.has-children') : null;
			if (firstParent) firstParent.classList.add('is-default');

			const syncLayout = () => {
				const hasOpenBranch = Boolean(nav?.querySelector('.catalog-nav__parent-item.open'));
				nav?.classList.toggle('has-open-branch', hasOpenBranch);
				document.dispatchEvent(new CustomEvent('itsoft:catalog-layout-change'));
			};

			const setBranch = (parent, open) => {
				if (parent.classList.contains('open') === open) return;
				const previous = nav.querySelector('.catalog-nav__parent-item.open');
				previous?.classList.remove('open');
				previous?.querySelector('.catalog-nav__toggle-btn')?.setAttribute('aria-expanded', 'false');
				if (open) {
					parent.classList.add('open');
					parent.querySelector('.catalog-nav__toggle-btn').setAttribute('aria-expanded', 'true');
				}
				syncLayout();
			};

			toggleBtns.forEach((button) => {
				const parent = button.closest('.catalog-nav__parent-item');
				parent.querySelector('.catalog-nav__parent-row').addEventListener('pointerenter', (event) => {
					if (desktopHover.matches && event.pointerType === 'mouse' && nav.classList.contains('active')) {
						setBranch(parent, true);
					}
				});
				button.addEventListener('click', (event) => {
					const desktopMouse = desktopHover.matches && event.detail > 0
						&& (event.pointerType ? event.pointerType === 'mouse' : !event.sourceCapabilities?.firesTouchEvents);
					const open = desktopMouse || !parent.classList.contains('open');
					setBranch(parent, open);
					if (open && window.innerWidth <= 1024) parent.querySelector('.catalog-nav__mobile-back')?.focus();
				});
			});

			nav?.querySelectorAll('.catalog-nav__mobile-back').forEach((button) => {
				button.addEventListener('click', () => {
					const parentItem = button.closest('.catalog-nav__parent-item');
					setBranch(parentItem, false);
					const branchToggle = parentItem?.querySelector('.catalog-nav__toggle-btn');
					branchToggle?.focus();
				});
			});
            
            // Toggle Body Scroll Observer
            // Watch for class changes on nav to set overflow
            const observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.attributeName === "class") {
                        const isMobile = window.innerWidth <= 1024;
                        if (nav.classList.contains('active') && isMobile) {
                            document.body.style.overflowY = 'hidden';
                        } else {
                            document.body.style.overflowY = '';
                        }
                    }
                });
            });
            
            observer.observe(nav, { attributes: true });

            // Also handle window resize to reset styles/classes if needed
            window.addEventListener('resize', () => {
                 if(window.innerWidth > 1024) {
                     document.body.style.overflowY = '';
                     // Optional: collapse accordions?
                 } else {
                     if(nav.classList.contains('active')) {
                         document.body.style.overflowY = 'hidden';
                     }
                 }
            });
        });
    </script>
</nav>
