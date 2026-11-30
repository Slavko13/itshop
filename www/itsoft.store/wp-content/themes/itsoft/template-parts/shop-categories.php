<?php
/**
 * Template part for displaying shop categories on the front page
 *
 * @package itsoft
 */

$cats = get_field( 'home_cats' );
if( !$cats ) {
    return;
}

$category_icons = array(
    'microsoft-office'     => 'microsoft-office.png',
    'microsoft-windows'    => 'microsoft-windows.png',
    'microsoft-365'        => 'microsoft-365.png',
    'microsoft-visio'      => 'microsoft-visio.png',
    'microsoft-project'    => 'microsoft-project.png',
    'windows-server-rds'   => 'windows-server.png',
    'microsoft-sql-server' => 'microsoft-sql-server.png',
);

$category_descriptions = array(
    'microsoft-office'     => __( '2016 / 2019 / 2021 / 2024 / macOS', 'itsoft' ),
    'microsoft-windows'    => __( 'Windows 10 / Windows 11', 'itsoft' ),
    'microsoft-365'        => __( 'Подписки Microsoft 365', 'itsoft' ),
    'microsoft-visio'      => __( 'Диаграммы и схемы', 'itsoft' ),
    'microsoft-project'    => __( 'Управление проектами', 'itsoft' ),
    'windows-server-rds'   => __( 'Серверные операционные системы', 'itsoft' ),
    'microsoft-sql-server' => __( 'Управление базами данных', 'itsoft' ),
);

$category_descriptions_mobile = array(
    'windows-server-rds' => __( 'Серверные ОС', 'itsoft' ),
);

// ACF repeaters can preserve non-zero array keys after rows are reordered.
// Track the first category that is actually rendered instead of trusting the
// source key so the mobile LCP image is always discovered eagerly.
$rendered_category_index = 0;
?>

<section class="shop-cats" id="home-categories" aria-labelledby="home-categories-title">
    <div class="home-section-heading">
        <div>
            <h2 class="shop-cats__title" id="home-categories-title"><?php esc_html_e( 'Каталог лицензий', 'itsoft' ); ?></h2>
        </div>
        <p><?php esc_html_e( 'Перейдите сразу к нужной линейке программ и версий', 'itsoft' ); ?></p>
    </div>
    
    <div class="shop-cats__list">
        <?php foreach( $cats as $cat ):
            // Reset variables for each iteration to prevent data leakage
            $image_url = null;
            $image_alt = '';
            
            $cat_obj = $cat['shop_category'];
            
            // Use transparent vector artwork for the featured category set.
            if ( isset( $category_icons[ $cat_obj->slug ] ) ) {
                $image_url = get_template_directory_uri() . '/assets/images/paper/home-categories/' . $category_icons[ $cat_obj->slug ];
                $image_alt = $cat['shop_category_name'] ?: $cat_obj->name;
            } else {
                $thumbnail_id = get_term_meta( $cat_obj->term_id, 'thumbnail_id', true );
                if ( $thumbnail_id ) {
                    $image_url = wp_get_attachment_url( $thumbnail_id );
                    $image_alt = get_post_meta( $thumbnail_id, '_wp_attachment_image_alt', true ) ?: $cat_obj->name;
                }
            }
            ?>
            <?php $category_link = get_term_link( $cat_obj, 'product_cat' ); ?>
            <?php if ( is_wp_error( $category_link ) ) { continue; } ?>
            <a class="shop-cats__item" href="<?php echo esc_url( $category_link ); ?>">
                <div class="shop-cats__name">
                    <span class="shop-cats__link"><?php echo esc_html( $cat['shop_category_name'] ?: $cat_obj->name ); ?></span>
                    <small>
                        <span class="shop-cats__description-desktop"><?php echo esc_html( $category_descriptions[ $cat_obj->slug ] ?? $cat_obj->description ); ?></span>
                        <span class="shop-cats__description-mobile"><?php echo esc_html( $category_descriptions_mobile[ $cat_obj->slug ] ?? ( $category_descriptions[ $cat_obj->slug ] ?? $cat_obj->description ) ); ?></span>
                    </small>
                </div>
                
                <div class="shop-cats__img">
                    <?php if ( $image_url ) : ?>
                        <img
                            src="<?php echo esc_url( $image_url ); ?>"
                            alt="<?php echo esc_attr( $image_alt ); ?>"
                            width="381"
                            height="174"
                            loading="<?php echo 0 === $rendered_category_index ? 'eager' : 'lazy'; ?>"
                            decoding="async"
                            <?php if ( 0 === $rendered_category_index ) : ?>fetchpriority="high"<?php endif; ?>
                        >
                    <?php endif; ?>
                </div>
                
                <div class="shop-cats__bottom">
                    <span class="shop-cats__btn"><?php esc_html_e( 'Смотреть товары', 'itsoft' ); ?> <span aria-hidden="true">→</span></span>
                </div>
            </a>
            <?php $rendered_category_index++; ?>
        <?php endforeach; ?>
    </div>

    <a class="shop-cats__catalog-link" href="<?php echo esc_url( get_permalink( wc_get_page_id( 'shop' ) ) ); ?>">
        <span><?php esc_html_e( 'Перейти в каталог', 'itsoft' ); ?></span>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12H20M13 5L20 12L13 19" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>
</section>
