<nav class="user-nav header-main__user" aria-label="<?php esc_attr_e( 'Личный кабинет и корзина', 'itsoft' ); ?>">
    <a class="user-nav__item user-nav__login<?php echo is_user_logged_in() ? ' user-nav__login--active' : ''; ?>" href="<?php echo esc_url( get_permalink( get_option( 'woocommerce_myaccount_page_id' ) ) ); ?>" aria-label="<?php esc_attr_e( 'Личный кабинет', 'itsoft' ); ?>">
        <span class="user-nav__icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <circle cx="12" cy="7.2" r="3.7" stroke="currentColor" stroke-width="1.6"/>
                <path d="M3.8 21v-1.7c0-3.5 3.6-5.5 8.2-5.5s8.2 2 8.2 5.5V21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
        </span>
        <span class="user-nav__text"><?php esc_html_e( 'Кабинет', 'itsoft' ); ?></span>
    </a>
    <a class="user-nav__item user-nav__cart" href="<?php echo esc_url( wc_get_cart_url() ); ?>" aria-label="<?php esc_attr_e( 'Корзина', 'itsoft' ); ?>">
        <span class="user-nav__icon">
            <svg width="22" height="24" viewBox="0 0 24 26" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M5 8h14l2 15H3L5 8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M8 10V6a4 4 0 0 1 8 0v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            <span class="user-nav__cart-count" data-cart-count aria-live="polite" hidden></span>
        </span>
        <span class="user-nav__text"><?php esc_html_e( 'Корзина', 'itsoft' ); ?></span>
    </a>
</nav>
