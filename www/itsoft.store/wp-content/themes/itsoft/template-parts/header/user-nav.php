<nav class="user-nav header-main__user" aria-label="<?php esc_attr_e( 'Личный кабинет и корзина', 'itsoft' ); ?>">
    <a class="user-nav__item user-nav__login<?php echo is_user_logged_in() ? ' user-nav__login--active' : ''; ?>" href="<?php echo esc_url( get_permalink( get_option( 'woocommerce_myaccount_page_id' ) ) ); ?>" aria-label="<?php esc_attr_e( 'Личный кабинет', 'itsoft' ); ?>">
        <span class="user-nav__icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <circle cx="12" cy="7.2" r="3.7" stroke="currentColor" stroke-width="1.6"/>
                <path d="M3.8 21v-1.7c0-3.5 3.6-5.5 8.2-5.5s8.2 2 8.2 5.5V21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            <svg class="user-nav__icon-catalog" width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="1.6"/>
                <path d="M4 21V19C4 15.7 7.6 14 12 14C16.4 14 20 15.7 20 19V21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            <svg class="user-nav__icon-mobile" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="3"/>
                <path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>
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
            <svg class="user-nav__icon-catalog" width="21" height="23" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M5 8H19L21 23H3L5 8Z" stroke-linejoin="round"/>
                <path d="M8 10V6C8 1 16 1 16 6V10" stroke-linecap="round"/>
            </svg>
            <svg class="user-nav__icon-purchase" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
                <path d="M5 8H19L20 21H4L5 8Z" stroke-linejoin="round"/>
                <path d="M8.5 9V6C8.5 4.1 10.1 2.5 12 2.5C13.9 2.5 15.5 4.1 15.5 6V9" stroke-linecap="round"/>
            </svg>
            <svg class="user-nav__icon-mobile" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 8h14l2 13H3L5 8Z"/>
                <path d="M8 9V7a4 4 0 0 1 8 0v2"/>
            </svg>
            <span class="user-nav__cart-count" data-cart-count aria-live="polite" hidden></span>
        </span>
        <span class="user-nav__text"><?php esc_html_e( 'Корзина', 'itsoft' ); ?></span>
    </a>
</nav>
