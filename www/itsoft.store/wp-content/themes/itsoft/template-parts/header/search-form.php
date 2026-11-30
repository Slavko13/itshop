<form class="search header-main__search" action="<?php echo esc_url( home_url( '/' ) ); ?>" method="get" role="search">
    <button type="button" class="search__mobile-button" aria-label="Открыть поиск" aria-controls="itsoft-header-search-panel" aria-expanded="false">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.3" stroke="currentColor" stroke-width="1.6"/><path d="M16.2 16.2L21 21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        <svg class="search__catalog-icon" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16L21 21" stroke-linecap="round"/></svg>
        <svg class="search__compact-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="1.7"/><path d="m15 15 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
        <span class="search__label"><?php esc_html_e( 'Поиск', 'itsoft' ); ?></span>
    </button>
    <div class="search__panel" id="itsoft-header-search-panel">
        <p class="search__panel-title" aria-hidden="true"><?php esc_html_e( 'Поиск', 'itsoft' ); ?></p>
        <div class="search__field">
            <span class="search__field-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="1.7"/><path d="m15 15 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>
            <label class="screen-reader-text" for="itsoft-header-search"><?php esc_html_e( 'Поиск по сайту', 'itsoft' ); ?></label>
            <input id="itsoft-header-search" type="search" name="s" class="search__input" placeholder="<?php esc_attr_e( 'Название программы', 'itsoft' ); ?>" required>
            <button type="submit" class="search__submit" aria-label="Найти" disabled><span><?php esc_html_e( 'Найти', 'itsoft' ); ?> <span aria-hidden="true">→</span></span></button>
        </div>
        <button type="button" class="search__mobile-close" aria-label="Закрыть поиск">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        </button>
        <?php
        $search_categories = array();
        foreach ( array( 'microsoft-office', 'microsoft-windows' ) as $search_slug ) {
            $search_term = get_term_by( 'slug', $search_slug, 'product_cat' );
            if ( ! $search_term instanceof WP_Term ) {
                continue;
            }
            $search_link = get_term_link( $search_term );
            if ( ! is_wp_error( $search_link ) ) {
                $search_categories[] = array( $search_term->name, $search_link );
            }
        }
        if ( $search_categories ) :
            ?>
            <section class="search__categories" aria-labelledby="itsoft-search-categories-title">
                <h2 id="itsoft-search-categories-title"><?php esc_html_e( 'Категории', 'itsoft' ); ?></h2>
                <ul class="search__category-list">
                    <?php foreach ( $search_categories as list( $search_name, $search_link ) ) : ?>
                        <li><a href="<?php echo esc_url( $search_link ); ?>"><?php echo esc_html( $search_name ); ?> <span aria-hidden="true">→</span></a></li>
                    <?php endforeach; ?>
                </ul>
            </section>
        <?php endif; ?>
    </div>
</form>
