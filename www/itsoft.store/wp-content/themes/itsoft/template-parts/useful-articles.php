<?php
/**
 * Template part for displaying useful articles on the front page
 *
 * @package itsoft
 */

$front_page_id = (int) get_option( 'page_on_front' );
$configured_category = function_exists( 'get_field' ) ? absint( get_field( 'home_articles_category', $front_page_id ) ) : 0;
$category_id = $configured_category ?: (int) get_option( 'default_category' );
$current_cat = get_category( $category_id );

if ( !$current_cat ) {
    return;
}

$args = [
    'cat'                 => $current_cat->term_id,
    'posts_per_page'      => 3,
    'ignore_sticky_posts' => 1,
    'no_found_rows'       => true,
];

$query = new WP_Query( $args );

if ( !$query->have_posts() ) {
    return;
}

$articles_url = home_url( '/articles/' );
$desktop_wrap = array(
    'Установка Windows 11 без Интернета' => '/(?<=Установка Windows 11 без)\s+(?=Интернета)/u',
    'Как скачать и активировать Microsoft Office 2024 LTSC Professional Plus' => '/(?<=Как скачать и активировать)\s+(?=Microsoft Office)|(?<=Microsoft Office 2024 LTSC)\s+(?=Professional Plus)/u',
);
?>

<section class="useful-articles" aria-labelledby="home-articles-title">
    <div class="home-section-heading">
        <div>
            <h2 class="useful-articles__title" id="home-articles-title"><?php esc_html_e( 'Полезные статьи', 'itsoft' ); ?></h2>
        </div>
        <a href="<?php echo esc_url( $articles_url ); ?>" class="btn-show-all"><?php esc_html_e( 'Все статьи', 'itsoft' ); ?> <span aria-hidden="true">→</span></a>
    </div>
    <div class="useful-articles__list">
        <?php
        $paper_covers = array( 'windows-offline.webp', 'office-2024.webp', 'license-key.webp' );
        $article_index = 0;
        while ( $query->have_posts() ) :
            $query->the_post();
            $paper_cover = $paper_covers[ $article_index ] ?? '';
            $article_title = get_the_title();
            $title_parts = array( $article_title );
            foreach ( $desktop_wrap as $prefix => $pattern ) {
                if ( str_starts_with( $article_title, $prefix ) ) {
                    $title_parts = preg_split( $pattern, $article_title ) ?: $title_parts;
                    break;
                }
            }
            ?>
            <div class="item-posts__item">
                <a
                    class="item-posts__link"
                    href="<?php the_permalink(); ?>"
                    aria-label="<?php echo esc_attr( sprintf( __( 'Открыть статью «%s»', 'itsoft' ), $article_title ) ); ?>"
                >
                    <?php if ( $paper_cover ) : ?>
                        <img
                            class="item-posts__thumb item-posts__thumb--paper"
                            src="<?php echo esc_url( get_template_directory_uri() . '/assets/images/paper/home-articles/' . $paper_cover ); ?>"
                            alt=""
                            width="382"
                            height="250"
                            loading="eager"
                            decoding="async"
                        >
                    <?php else : ?>
                        <?php itsoft_article_thumbnail( 0, 'item-posts__thumb', 'eager' ); ?>
                    <?php endif; ?>
                </a>
                <div class="item-posts__info">
                    <div class="item-posts__status">
                        <time class="item-posts__date" datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>">
                            <?php echo get_the_date( 'j F Y' ); ?>
                        </time>
                    </div>
                    <a class="item-posts__title" href="<?php the_permalink(); ?>">
                        <?php foreach ( $title_parts as $line => $part ) : ?>
                            <?php if ( $line > 0 ) : ?><br class="item-posts__desktop-break" /><?php endif; ?>
                            <?php echo esc_html( $part ); ?>
                        <?php endforeach; ?>
                    </a>
                    <a class="item-posts__read-more" href="<?php the_permalink(); ?>">
                        <?php esc_html_e( 'Читать статью', 'itsoft' ); ?> <span aria-hidden="true">↗</span>
                    </a>
                </div>
            </div>
            <?php $article_index++; ?>
        <?php endwhile; ?>
        <?php wp_reset_postdata(); ?>
    </div>
    <div class="useful-articles__more">
        <a href="<?php echo esc_url( $articles_url ); ?>" class="useful-articles__show-more">
            <span><?php esc_html_e( 'Все статьи', 'itsoft' ); ?></span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12H19M13 6L19 12L13 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
    </div>
</section>
