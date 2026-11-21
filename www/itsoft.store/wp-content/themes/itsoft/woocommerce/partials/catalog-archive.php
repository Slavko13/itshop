<?php
/**
 * Shared product archive layout for the shop, product categories and tags.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

global $wp_query;

$current_term     = get_queried_object();
$is_category_term = $current_term instanceof WP_Term && 'product_cat' === $current_term->taxonomy;
$is_tag_term      = $current_term instanceof WP_Term && 'product_tag' === $current_term->taxonomy;
$is_term          = $is_category_term || $is_tag_term;
$term_id          = $is_term ? (int) $current_term->term_id : 0;
$shop_url         = get_permalink( wc_get_page_id( 'shop' ) );
$term_link        = $is_term ? get_term_link( $current_term ) : $shop_url;
$term_link        = ! is_wp_error( $term_link ) ? $term_link : home_url( '/' );
$term_desc        = $is_term ? term_description( $term_id, $current_term->taxonomy ) : '';
$is_shop_archive  = ! $is_term;
$term_slug        = $is_term ? (string) $current_term->slug : '';
$page_title       = $is_term ? single_term_title( '', false ) : esc_html__( 'Каталог лицензионного ПО', 'itsoft' );

$category_tree      = itsoft_get_catalog_category_tree();
$category_tree_html = itsoft_render_catalog_category_tree(
	$category_tree,
	array(
		'current_id' => $is_category_term ? $term_id : 0,
		'open_first' => ! $is_category_term,
	)
);

$active_root_id = 0;
if ( $is_category_term ) {
	$category_ancestors = array_reverse( get_ancestors( $term_id, 'product_cat' ) );
	$active_root_id      = $category_ancestors ? (int) reset( $category_ancestors ) : $term_id;
} elseif ( ! empty( $category_tree[0]['term'] ) && $category_tree[0]['term'] instanceof WP_Term ) {
	$active_root_id = (int) $category_tree[0]['term']->term_id;
}

$active_root_node = null;
foreach ( $category_tree as $category_node ) {
	if ( ! empty( $category_node['term'] ) && (int) $category_node['term']->term_id === $active_root_id ) {
		$active_root_node = $category_node;
		break;
	}
}

$search_value = get_search_query( false );
$paged        = max( 1, (int) get_query_var( 'paged' ), (int) get_query_var( 'page' ) );
$max_pages    = isset( $wp_query->max_num_pages ) ? (int) $wp_query->max_num_pages : 1;
$has_products = woocommerce_product_loop();
$product_count = isset( $wp_query->found_posts ) ? (int) $wp_query->found_posts : 0;
$is_empty_category = $is_category_term && ! $has_products;
$is_office_root    = 'microsoft-office' === $term_slug;
$is_windows_root   = 'microsoft-windows' === $term_slug;
$is_office_branch  = $is_category_term && 37 === $active_root_id;
$is_sql_empty      = $is_empty_category && 'microsoft-sql-server' === $term_slug;

if ( $is_empty_category ) {
	$term_desc = '';
}

$catalog_leads = array(
	'microsoft-office'     => __( 'Выберите версию и редакцию. Ключ активации придёт на e-mail после оплаты.', 'itsoft' ),
	'microsoft-windows'    => __( 'Выберите лицензию для Windows 10 или Windows 11.', 'itsoft' ),
	'microsoft-365'        => __( 'Подписки на офисные приложения и облачные сервисы Microsoft.', 'itsoft' ),
	'microsoft-sql-server' => __( 'Лицензии для серверов баз данных.', 'itsoft' ),
);

$catalog_lead = $catalog_leads[ $term_slug ] ?? ( $is_category_term
	? __( 'Выберите подходящую лицензию — электронные товары приходят на e-mail после оплаты.', 'itsoft' )
	: __( 'Выберите программу для работы, учёбы или бизнеса.', 'itsoft' ) );

$preserve_keys   = array( 'orderby', 'order', 'min_price', 'max_price' );
$preserved_query = array();

foreach ( $preserve_keys as $key ) {
	if ( isset( $_GET[ $key ] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$preserved_query[ $key ] = sanitize_text_field( wp_unslash( $_GET[ $key ] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
	}
}

if ( $has_products ) {
	remove_action( 'woocommerce_before_shop_loop', 'woocommerce_result_count', 20 );
	remove_action( 'woocommerce_before_shop_loop', 'woocommerce_catalog_ordering', 30 );
	do_action( 'woocommerce_before_shop_loop' );
	add_action( 'woocommerce_before_shop_loop', 'woocommerce_result_count', 20 );
	add_action( 'woocommerce_before_shop_loop', 'woocommerce_catalog_ordering', 30 );
}

remove_action( 'woocommerce_shop_loop_header', 'woocommerce_product_taxonomy_archive_header', 10 );
do_action( 'woocommerce_shop_loop_header' );
add_action( 'woocommerce_shop_loop_header', 'woocommerce_product_taxonomy_archive_header', 10 );
?>

<main class="catalog<?php echo $is_shop_archive ? ' catalog--shop' : ' catalog--category'; ?><?php echo $is_empty_category ? ' catalog--empty' : ''; ?><?php echo $term_slug ? ' catalog--' . esc_attr( sanitize_html_class( $term_slug ) ) : ''; ?>">
	<div class="grid-container catalog__shell">
		<nav class="breadcrumbs catalog__breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php
			kama_breadcrumbs(
				' ',
				array(
					'paged' => '<li class="breadcrumbs__item breadcrumbs__item_current"><span class="breadcrumbs__current" itemprop="name">' . esc_html__( 'Страница %d', 'itsoft' ) . '</span></li>',
				)
			);
			?>
		</nav>

		<header class="catalog__hero">
			<div>
				<?php if ( $is_category_term && $current_term->parent ) : ?>
					<?php $parent_term = get_term( (int) $current_term->parent, 'product_cat' ); ?>
					<?php if ( $parent_term && ! is_wp_error( $parent_term ) ) : ?>
						<a class="catalog__parent" href="<?php echo esc_url( get_term_link( $parent_term ) ); ?>">
							<span aria-hidden="true">←</span>
							<?php echo esc_html( sprintf( __( 'Назад в %s', 'itsoft' ), $parent_term->name ) ); ?>
						</a>
					<?php endif; ?>
				<?php endif; ?>
				<h1 class="catalog__title"><?php echo esc_html( $page_title ); ?></h1>
				<p class="catalog__lead">
					<?php
					if ( $is_tag_term ) {
						echo esc_html( sprintf( __( 'Лицензии и программы с меткой «%s». Электронные товары приходят на e-mail после оплаты.', 'itsoft' ), $current_term->name ) );
					} else {
						echo esc_html( $catalog_lead );
					}
					?>
				</p>
			</div>
		</header>

		<?php if ( $category_tree && ! $is_shop_archive && ! $is_sql_empty ) : ?>
			<nav class="catalog-categories catalog-categories--taxonomy" aria-label="<?php esc_attr_e( 'Категории товаров', 'itsoft' ); ?>">
				<?php if ( $is_office_root || $is_office_branch ) : ?>
				<div class="catalog-categories__rail" aria-label="<?php esc_attr_e( 'Основные категории', 'itsoft' ); ?>">
					<a class="catalog-category-tile catalog-category-tile--all" href="<?php echo esc_url( $shop_url ); ?>">
						<span class="catalog-category-tile__all-icon" aria-hidden="true">⊞</span>
						<span class="catalog-category-tile__copy"><strong><?php esc_html_e( 'Все товары', 'itsoft' ); ?></strong></span>
					</a>
					<?php foreach ( $category_tree as $category_node ) : ?>
						<?php
						if ( empty( $category_node['term'] ) || ! $category_node['term'] instanceof WP_Term ) {
							continue;
						}
						$category_term    = $category_node['term'];
						$category_link    = get_term_link( $category_term );
						$category_artwork = itsoft_get_catalog_category_artwork( $category_term );
						$is_active_root   = (int) $category_term->term_id === $active_root_id;
						if ( is_wp_error( $category_link ) ) {
							continue;
						}
						?>
						<a class="catalog-category-tile<?php echo $is_active_root ? ' catalog-category-tile--active' : ''; ?>" href="<?php echo esc_url( $category_link ); ?>"<?php echo $is_active_root ? ' aria-current="page"' : ''; ?>>
							<span class="catalog-category-tile__copy">
								<strong><?php echo esc_html( $category_term->name ); ?></strong>
								<small><?php echo esc_html( sprintf( _n( '%s товар', '%s товаров', (int) $category_term->count, 'itsoft' ), number_format_i18n( (int) $category_term->count ) ) ); ?></small>
							</span>
							<?php if ( $category_artwork['url'] ) : ?>
								<img src="<?php echo esc_url( $category_artwork['url'] ); ?>" alt="<?php echo esc_attr( $category_artwork['alt'] ); ?>" width="80" height="80" loading="lazy" decoding="async">
							<?php endif; ?>
						</a>
					<?php endforeach; ?>
				</div>
				<?php endif; ?>

				<?php if ( ! empty( $active_root_node['children'] ) ) : ?>
					<div class="catalog-categories__versions" aria-label="<?php esc_attr_e( 'Версии программ', 'itsoft' ); ?>">
						<span class="catalog-categories__versions-label"><?php echo esc_html( $is_office_branch ? 'Microsoft Office' : __( 'Версия', 'itsoft' ) ); ?></span>
						<a class="catalog-version-chip<?php echo $term_id === $active_root_id ? ' catalog-version-chip--active' : ''; ?>" href="<?php echo esc_url( get_term_link( $active_root_id, 'product_cat' ) ); ?>"<?php echo $term_id === $active_root_id ? ' aria-current="page"' : ''; ?>><?php esc_html_e( 'Все версии', 'itsoft' ); ?></a>
						<?php foreach ( $active_root_node['children'] as $child_node ) : ?>
							<?php
							if ( empty( $child_node['term'] ) || ! $child_node['term'] instanceof WP_Term ) {
								continue;
							}
							$child_term = $child_node['term'];
							$child_link = get_term_link( $child_term );
							if ( is_wp_error( $child_link ) ) {
								continue;
							}
							?>
							<a class="catalog-version-chip<?php echo $term_id === (int) $child_term->term_id ? ' catalog-version-chip--active' : ''; ?>" href="<?php echo esc_url( $child_link ); ?>"<?php echo $term_id === (int) $child_term->term_id ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $child_term->name ); ?></a>
						<?php endforeach; ?>
					</div>
				<?php endif; ?>
			</nav>
		<?php endif; ?>

		<div class="catalog__layout">
			<?php if ( $is_shop_archive ) : ?>
			<aside class="catalog-sidebar" data-catalog-sidebar>
				<div class="catalog-sidebar__header">
					<h2 class="catalog-sidebar__title"><?php esc_html_e( 'Категории', 'itsoft' ); ?></h2>
					<button class="catalog-sidebar__toggle" type="button" aria-expanded="false" aria-controls="catalog-sidebar-tree">
						<span class="catalog-sidebar__toggle-label"><?php esc_html_e( 'Категории', 'itsoft' ); ?></span>
						<span class="catalog-sidebar__toggle-icon" aria-hidden="true"><?php echo itsoft_catalog_get_icon( 'menu' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></span>
					</button>
				</div>
				<div class="catalog-sidebar__body" id="catalog-sidebar-tree">
					<?php echo $category_tree_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				</div>
			</aside>
			<?php endif; ?>

			<section class="catalog__main" aria-labelledby="catalog-products-heading">
				<h2 class="screen-reader-text" id="catalog-products-heading"><?php esc_html_e( 'Товары', 'itsoft' ); ?></h2>

				<?php if ( ! $is_sql_empty ) : ?>
				<div class="catalog__filters catalog-filters">
					<form class="catalog-filters__search" role="search" method="get" action="<?php echo esc_url( $term_link ); ?>">
						<label class="catalog-filters__field">
							<span class="catalog-filters__icon" aria-hidden="true">
								<?php echo itsoft_catalog_get_icon( 'search' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
							</span>
							<span class="screen-reader-text"><?php esc_html_e( 'Поиск по каталогу', 'itsoft' ); ?></span>
							<input class="catalog-filters__input" type="search" name="s" value="<?php echo esc_attr( $search_value ); ?>" placeholder="<?php esc_attr_e( 'Найти программу или лицензию', 'itsoft' ); ?>" autocomplete="off" />
						</label>
						<input type="hidden" name="post_type" value="product" />
						<?php if ( $is_category_term ) : ?>
							<input type="hidden" name="product_cat" value="<?php echo esc_attr( $current_term->slug ); ?>" />
						<?php elseif ( $is_tag_term ) : ?>
							<input type="hidden" name="product_tag" value="<?php echo esc_attr( $current_term->slug ); ?>" />
						<?php endif; ?>
						<?php foreach ( $preserved_query as $key => $value ) : ?>
							<input type="hidden" name="<?php echo esc_attr( $key ); ?>" value="<?php echo esc_attr( $value ); ?>" />
						<?php endforeach; ?>
						<button class="catalog-filters__submit" type="submit"><span class="catalog-filters__submit-label"><?php esc_html_e( 'Найти', 'itsoft' ); ?></span><span aria-hidden="true">→</span></button>
					</form>

					<div class="catalog-filters__base">
						<div class="catalog-filters__results" aria-live="polite">
							<?php if ( $has_products ) : ?>
								<strong><?php echo esc_html( $is_shop_archive ? __( 'Все товары', 'itsoft' ) : ( $is_office_root ? __( 'Все товары Office', 'itsoft' ) : __( 'Товары', 'itsoft' ) ) ); ?></strong>
								<span><?php echo esc_html( sprintf( _n( '%s товар', '%s товаров', $product_count, 'itsoft' ), number_format_i18n( $product_count ) ) ); ?></span>
							<?php endif; ?>
						</div>
						<div class="catalog-filters__ordering"><?php if ( $has_products ) { woocommerce_catalog_ordering(); } ?></div>
					</div>
				</div>
				<?php endif; ?>

				<?php if ( $has_products ) : ?>
					<div class="catalog-grid" data-catalog-grid="true" data-max-pages="<?php echo esc_attr( $max_pages ); ?>" data-current-page="<?php echo esc_attr( $paged ); ?>">
						<div class="catalog-grid__list">
							<?php $GLOBALS['itsoft_prioritize_next_catalog_image'] = 1 === (int) $paged; ?>
							<?php while ( have_posts() ) : ?>
								<?php the_post(); ?>
								<?php do_action( 'woocommerce_shop_loop' ); ?>
								<?php wc_get_template_part( 'content', 'product-card' ); ?>
							<?php endwhile; ?>
						</div>
						<div class="catalog-grid__status" role="status" aria-live="polite"></div>
						<button class="catalog-grid__more btn" type="button" hidden><?php esc_html_e( 'Показать ещё', 'itsoft' ); ?></button>
						<div class="catalog-grid__sentinel" aria-hidden="true"></div>
						<noscript class="catalog-grid__pagination"><?php woocommerce_pagination(); ?></noscript>
					</div>
				<?php else : ?>
					<div class="catalog-empty<?php echo $is_sql_empty ? ' catalog-empty--support' : ''; ?>">
						<span class="catalog-empty__icon" aria-hidden="true"><?php echo $is_empty_category ? '▢' : '⌕'; ?></span>
						<h2><?php echo esc_html( $is_sql_empty ? __( 'Товаров пока нет', 'itsoft' ) : __( 'В этой категории пока нет товаров', 'itsoft' ) ); ?></h2>
						<p><?php echo esc_html( $is_sql_empty ? __( 'Посмотрите другие лицензии в каталоге или уточните наличие в поддержке.', 'itsoft' ) : __( 'Посмотрите другие версии Office или выберите программу в каталоге.', 'itsoft' ) ); ?></p>
						<div class="catalog-empty__actions">
							<a class="btn catalog-empty__button" href="<?php echo esc_url( $shop_url ); ?>"><?php echo esc_html( $is_sql_empty ? __( 'В каталог →', 'itsoft' ) : __( 'Показать весь каталог →', 'itsoft' ) ); ?></a>
							<?php if ( $is_sql_empty ) : ?><a class="catalog-empty__support" href="https://t.me/itsoft_store" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Написать в Telegram ↗', 'itsoft' ); ?></a><?php endif; ?>
							<?php if ( 'microsoft-365' === $term_slug ) : ?><a class="catalog-empty__back" href="<?php echo esc_url( get_term_link( $active_root_id, 'product_cat' ) ); ?>"><?php esc_html_e( 'Вернуться в Microsoft Office', 'itsoft' ); ?></a><?php endif; ?>
						</div>
					</div>
					<?php if ( 'microsoft-365' === $term_slug ) : ?>
					<div class="catalog-empty-context">
						<section><h2><?php esc_html_e( 'Что входит в Microsoft 365', 'itsoft' ); ?></h2><p><?php esc_html_e( 'Microsoft 365 объединяет офисные приложения и облачные сервисы. В зависимости от подписки в неё могут входить Word, Excel, PowerPoint и Outlook.', 'itsoft' ); ?></p></section>
						<section><h2><?php esc_html_e( 'Для каких задач подойдёт', 'itsoft' ); ?></h2><p><?php esc_html_e( 'Для учёбы, личных проектов и работы в команде. Документы можно хранить в облаке, открывать с разных устройств и редактировать вместе с коллегами.', 'itsoft' ); ?></p></section>
					</div>
					<?php endif; ?>
				<?php endif; ?>

				<?php if ( $term_desc ) : ?>
					<div class="catalog__description catalog__description--below"><?php echo wp_kses_post( wpautop( $term_desc ) ); ?></div>
				<?php endif; ?>
			</section>
		</div>
	</div>
</main>

<?php
if ( $has_products ) {
	remove_action( 'woocommerce_after_shop_loop', 'woocommerce_pagination', 10 );
	do_action( 'woocommerce_after_shop_loop' );
	add_action( 'woocommerce_after_shop_loop', 'woocommerce_pagination', 10 );
}

