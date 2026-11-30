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
$requested_post_type = get_query_var( 'post_type' );
$is_catalog_search   = is_search() && (
	'product' === $requested_post_type
	|| ( is_array( $requested_post_type ) && in_array( 'product', $requested_post_type, true ) )
);
$term_id          = $is_term ? (int) $current_term->term_id : 0;
$shop_url         = get_permalink( wc_get_page_id( 'shop' ) );
$term_link        = $is_term ? get_term_link( $current_term ) : $shop_url;
$term_link        = ! is_wp_error( $term_link ) ? $term_link : home_url( '/' );
$term_desc        = $is_term ? term_description( $term_id, $current_term->taxonomy ) : '';
$is_shop_archive  = ! $is_term;
$term_slug        = $is_term ? (string) $current_term->slug : '';
$use_compact_category = $is_category_term && in_array( $term_slug, array( 'office-dlya-macos', 'microsoft-365', 'microsoft-windows', 'microsoft-sql-server' ), true );
$page_title       = $is_catalog_search
	? esc_html__( 'Поиск по каталогу', 'itsoft' )
	: ( $is_term ? single_term_title( '', false ) : esc_html__( 'Каталог лицензионного ПО', 'itsoft' ) );
$page_title = str_replace( 'MacOS', 'macOS', $page_title );

$category_tree      = itsoft_get_catalog_category_tree( true );
$category_tree_html = itsoft_render_catalog_category_tree(
	$category_tree,
	array(
		'current_id' => $is_category_term ? $term_id : 0,
		'open_first' => ! $is_category_term && ! $is_catalog_search,
		'current_mark' => $use_compact_category,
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
$has_catalog_sidebar = ! empty( $category_tree_html );

if ( $is_empty_category ) {
	$term_desc = '';
}

$catalog_leads = array(
	'microsoft-office'     => __( 'Выберите версию и редакцию. Ключ активации придёт на e-mail после оплаты.', 'itsoft' ),
	'microsoft-windows'    => __( 'Выберите лицензию для Windows 10 или Windows 11.', 'itsoft' ),
	'microsoft-365'        => __( 'Подписки на офисные приложения и облачные сервисы Microsoft.', 'itsoft' ),
	'microsoft-sql-server' => __( 'Лицензии для серверов баз данных.', 'itsoft' ),
);

$catalog_lead = $is_catalog_search
	? __( 'Найдите программу, версию или лицензию по названию.', 'itsoft' )
	: ( $catalog_leads[ $term_slug ] ?? ( $is_category_term
		? __( 'Выберите подходящую лицензию — электронные товары приходят на e-mail после оплаты.', 'itsoft' )
		: __( 'Выберите программу для работы, учёбы или бизнеса.', 'itsoft' ) ) );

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

<main class="catalog<?php echo $is_shop_archive ? ' catalog--shop' : ' catalog--category'; ?><?php echo $is_catalog_search ? ' catalog--search' : ''; ?><?php echo $has_catalog_sidebar ? ' catalog--with-sidebar' : ''; ?><?php echo $is_empty_category ? ' catalog--empty' : ''; ?><?php echo $use_compact_category ? ' catalog--compact-category' : ''; ?><?php echo $term_slug ? ' catalog--' . esc_attr( sanitize_html_class( $term_slug ) ) : ''; ?>">
	<div class="grid-container catalog__shell">
		<nav class="breadcrumbs catalog__breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'itsoft' ); ?>">
			<?php if ( $is_shop_archive ) : ?>
				<?php $catalog_breadcrumb_label = $is_catalog_search ? __( 'Поиск', 'itsoft' ) : __( 'Каталог лицензионного ПО', 'itsoft' ); ?>
				<ul class="breadcrumbs__list" itemscope itemtype="https://schema.org/BreadcrumbList">
					<li class="breadcrumbs__item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
						<a class="breadcrumbs__link" itemprop="item" href="<?php echo esc_url( home_url( '/' ) ); ?>"><span itemprop="name"><?php esc_html_e( 'Главная', 'itsoft' ); ?></span></a>
						<meta itemprop="position" content="1" />
					</li>
					<?php if ( $is_catalog_search ) : ?>
						<li class="breadcrumbs__item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
							<a class="breadcrumbs__link" itemprop="item" href="<?php echo esc_url( $shop_url ); ?>"><span itemprop="name"><?php esc_html_e( 'Каталог', 'itsoft' ); ?></span></a>
							<meta itemprop="position" content="2" />
						</li>
					<?php endif; ?>
					<li class="breadcrumbs__item breadcrumbs__item_current" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
						<span class="breadcrumbs__current" itemprop="name"><?php echo esc_html( $catalog_breadcrumb_label ); ?></span>
						<meta itemprop="position" content="<?php echo $is_catalog_search ? '3' : '2'; ?>" />
					</li>
				</ul>
			<?php elseif ( $use_compact_category || $is_office_root ) : ?>
				<?php
				$breadcrumb_items = array(
					array( 'url' => home_url( '/' ), 'label' => __( 'Главная', 'itsoft' ) ),
					array( 'url' => $shop_url, 'label' => __( 'Каталог', 'itsoft' ) ),
				);
				foreach ( $category_ancestors as $ancestor_id ) {
					$ancestor = get_term( (int) $ancestor_id, 'product_cat' );
					if ( ! $ancestor instanceof WP_Term ) {
						continue;
					}
					$ancestor_url = get_term_link( $ancestor );
					if ( ! is_wp_error( $ancestor_url ) ) {
						$breadcrumb_items[] = array( 'url' => $ancestor_url, 'label' => $ancestor->name );
					}
				}
				?>
				<ol class="breadcrumbs__list<?php echo $category_ancestors ? ' breadcrumbs__list--nested-category' : ''; ?>" itemscope itemtype="https://schema.org/BreadcrumbList">
					<?php foreach ( $breadcrumb_items as $index => $item ) : ?>
						<li class="breadcrumbs__item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
							<a class="breadcrumbs__link" itemprop="item" href="<?php echo esc_url( $item['url'] ); ?>"><span itemprop="name"><?php echo esc_html( $item['label'] ); ?></span></a>
							<meta itemprop="position" content="<?php echo esc_attr( $index + 1 ); ?>" />
						</li>
					<?php endforeach; ?>
					<li class="breadcrumbs__item breadcrumbs__item_current" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
						<span class="breadcrumbs__current" itemprop="name" aria-current="page"><?php echo esc_html( $page_title ); ?></span>
						<meta itemprop="position" content="<?php echo esc_attr( count( $breadcrumb_items ) + 1 ); ?>" />
					</li>
				</ol>
			<?php else : ?>
				<?php
				kama_breadcrumbs(
					' ',
					array(
						'paged' => '<li class="breadcrumbs__item breadcrumbs__item_current"><span class="breadcrumbs__current" itemprop="name">' . esc_html__( 'Страница %d', 'itsoft' ) . '</span></li>',
					)
				);
				?>
			<?php endif; ?>
		</nav>

		<header class="catalog__hero">
			<div>
				<?php if ( $is_category_term && $current_term->parent && ! $use_compact_category ) : ?>
					<?php $parent_term = get_term( (int) $current_term->parent, 'product_cat' ); ?>
					<?php if ( $parent_term && ! is_wp_error( $parent_term ) ) : ?>
						<a class="catalog__parent" href="<?php echo esc_url( get_term_link( $parent_term ) ); ?>">
							<span aria-hidden="true">←</span>
							<?php echo esc_html( sprintf( __( 'Назад в %s', 'itsoft' ), $parent_term->name ) ); ?>
						</a>
					<?php endif; ?>
				<?php endif; ?>
				<h1 class="catalog__title"><?php echo esc_html( $page_title ); ?></h1>
				<?php if ( ! $use_compact_category ) : ?>
				<p class="catalog__lead">
					<?php
					if ( $is_tag_term ) {
						echo esc_html( sprintf( __( 'Лицензии и программы с меткой «%s». Электронные товары приходят на e-mail после оплаты.', 'itsoft' ), $current_term->name ) );
					} else {
						echo esc_html( $catalog_lead );
					}
					?>
				</p>
				<?php endif; ?>
			</div>
		</header>

		<div class="catalog__layout">
			<?php if ( $has_catalog_sidebar ) : ?>
			<aside class="catalog-sidebar" data-catalog-sidebar>
				<div class="catalog-sidebar__header">
					<h2 class="catalog-sidebar__title"><?php esc_html_e( 'Категории', 'itsoft' ); ?></h2>
					<button class="catalog-sidebar__toggle" type="button" aria-expanded="false" aria-controls="catalog-sidebar-tree">
						<span class="catalog-sidebar__toggle-label"><?php esc_html_e( 'Категории', 'itsoft' ); ?></span>
						<span class="catalog-sidebar__toggle-icon" aria-hidden="true"><?php echo itsoft_catalog_get_icon( $use_compact_category ? 'chevron-down' : 'menu' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></span>
					</button>
				</div>
				<div class="catalog-sidebar__body" id="catalog-sidebar-tree">
					<?php echo $category_tree_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				</div>
				<?php if ( $is_category_term ) : ?>
					<span class="catalog-sidebar__current"><?php echo esc_html( $page_title ); ?></span>
				<?php endif; ?>
			</aside>
			<?php endif; ?>

			<section class="catalog__main" aria-labelledby="catalog-products-heading">
				<h2 class="screen-reader-text" id="catalog-products-heading"><?php esc_html_e( 'Товары', 'itsoft' ); ?></h2>

				<?php if ( ! $is_sql_empty || $is_empty_category ) : ?>
				<div class="catalog__filters catalog-filters">
					<form class="catalog-filters__search" id="itsoft-catalog-search" role="search" method="get" action="<?php echo esc_url( $term_link ); ?>">
						<label class="catalog-filters__field">
							<span class="catalog-filters__icon" aria-hidden="true">
								<span class="catalog-filters__icon-desktop"><?php echo itsoft_catalog_get_icon( $use_compact_category ? 'compact-search' : 'archive-search' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></span>
								<span class="catalog-filters__icon-mobile"><?php echo itsoft_catalog_get_icon( 'compact-search' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></span>
							</span>
							<span class="screen-reader-text"><?php esc_html_e( 'Поиск по каталогу', 'itsoft' ); ?></span>
							<input class="catalog-filters__input" type="search" name="s" value="<?php echo esc_attr( $search_value ); ?>" placeholder="<?php esc_attr_e( 'Название программы', 'itsoft' ); ?>" autocomplete="off" />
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

					<?php if ( $has_products || ! $use_compact_category ) : ?>
					<div class="catalog-filters__base">
						<div class="catalog-filters__results" aria-live="polite">
							<?php if ( $has_products ) : ?>
								<strong><?php echo esc_html( $is_catalog_search ? __( 'Результаты поиска', 'itsoft' ) : ( $is_shop_archive ? __( 'Все товары', 'itsoft' ) : ( $is_office_root ? __( 'Все товары Office', 'itsoft' ) : __( 'Товары', 'itsoft' ) ) ) ); ?></strong>
								<span><?php echo esc_html( sprintf( itsoft_plural_form( $product_count, array( __( '%s товар', 'itsoft' ), __( '%s товара', 'itsoft' ), __( '%s товаров', 'itsoft' ) ) ), number_format_i18n( $product_count ) ) ); ?></span>
							<?php endif; ?>
						</div>
						<div class="catalog-filters__ordering">
							<?php if ( $has_products ) : ?>
								<span class="catalog-filters__ordering-label"><?php esc_html_e( 'Сортировка', 'itsoft' ); ?></span>
								<?php woocommerce_catalog_ordering(); ?>
							<?php endif; ?>
						</div>
					</div>
					<?php endif; ?>
				</div>
				<?php endif; ?>

				<div class="catalog-search-error" hidden role="alert" data-search-title="<?php esc_attr_e( 'Поиск по каталогу', 'itsoft' ); ?>">
					<span class="catalog-empty__icon" aria-hidden="true">
						<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="10" cy="10" r="6.5" stroke="currentColor" stroke-width="1.6"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
					</span>
					<div>
						<h2><?php esc_html_e( 'Не удалось загрузить товары', 'itsoft' ); ?></h2>
						<p><?php esc_html_e( 'Попробуйте ещё раз. Ваш запрос сохранён.', 'itsoft' ); ?></p>
					</div>
					<button class="btn catalog-empty__button" type="submit" form="itsoft-catalog-search"><?php esc_html_e( 'Повторить поиск', 'itsoft' ); ?></button>
				</div>

				<?php if ( $has_products ) : ?>
					<div class="catalog-grid" data-catalog-grid="true" data-pagination-mode="pages" data-max-pages="<?php echo esc_attr( $max_pages ); ?>" data-current-page="<?php echo esc_attr( $paged ); ?>">
						<div class="catalog-grid__list">
							<?php $GLOBALS['itsoft_prioritize_next_catalog_image'] = 1 === (int) $paged; ?>
							<?php while ( have_posts() ) : ?>
								<?php the_post(); ?>
								<?php do_action( 'woocommerce_shop_loop' ); ?>
								<?php if ( $use_compact_category ) : ?>
									<?php wc_get_template( 'content-product-card.php', array( 'catalog_category_card' => $term_slug ) ); ?>
								<?php else : ?>
									<?php wc_get_template_part( 'content', 'product-card' ); ?>
								<?php endif; ?>
							<?php endwhile; ?>
						</div>
						<div class="catalog-grid__status" role="status" aria-live="polite"></div>
						<button class="catalog-grid__more btn" type="button" hidden><?php esc_html_e( 'Показать ещё', 'itsoft' ); ?></button>
						<div class="catalog-grid__sentinel" aria-hidden="true"></div>
						<?php if ( ! $use_compact_category || $max_pages > 1 ) : ?>
						<div class="catalog-grid__pagination">
							<span class="catalog-grid__pagination-summary">
								<?php
								echo esc_html(
									sprintf(
										/* translators: 1: products shown on the current page, 2: total products. */
										__( 'Показано %1$s из %2$s товаров', 'itsoft' ),
										number_format_i18n( count( $wp_query->posts ) ),
										number_format_i18n( $product_count )
									)
								);
								?>
							</span>
							<?php
							woocommerce_pagination(
								array(
									'prev_text' => __( '← Назад', 'itsoft' ),
									'next_text' => __( 'Далее →', 'itsoft' ),
								)
							);
							?>
						</div>
						<?php endif; ?>
					</div>
				<?php else : ?>
					<div class="catalog-empty<?php echo $is_sql_empty ? ' catalog-empty--support' : ''; ?>">
						<span class="catalog-empty__icon" aria-hidden="true"><?php echo itsoft_catalog_get_icon( $is_catalog_search ? 'search' : 'folder' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></span>
					<div class="catalog-empty__copy">
					<h2><?php echo esc_html( $is_catalog_search ? __( 'Ничего не найдено', 'itsoft' ) : __( 'В этой категории пока нет товаров', 'itsoft' ) ); ?></h2>
					<p><?php echo esc_html( $is_catalog_search ? __( 'Проверьте написание или введите другое название программы.', 'itsoft' ) : ( 'microsoft-365' === $term_slug ? __( 'Когда подписки появятся в продаже, они будут здесь.', 'itsoft' ) : ( $is_sql_empty ? __( 'Когда лицензии SQL Server появятся в продаже, они будут здесь.', 'itsoft' ) : __( 'Когда товары появятся в продаже, они будут здесь.', 'itsoft' ) ) ) ); ?></p>
					</div>
						<div class="catalog-empty__actions">
						<a class="btn catalog-empty__button" href="<?php echo esc_url( $is_catalog_search ? $shop_url : ( 'microsoft-365' === $term_slug ? get_term_link( $active_root_id, 'product_cat' ) : $shop_url ) ); ?>"><?php echo esc_html( $is_catalog_search ? __( 'Очистить поиск', 'itsoft' ) : ( 'microsoft-365' === $term_slug ? __( 'Посмотреть Microsoft Office', 'itsoft' ) : __( 'Вернуться в каталог', 'itsoft' ) ) ); ?></a>
						</div>
					</div>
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

