<?php
/**
 * Create the isolated eight-review Paper fixture for local acceptance.
 *
 * Run with:
 * docker compose exec -T wordpress wp eval-file /workspace/scripts/setup-paper-review-fixture.php --allow-root
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( 1 );
}

if ( 'local' !== wp_get_environment_type() ) {
	WP_CLI::error( 'The Paper review fixture is only allowed on a local environment.' );
}

$product_id = (int) ( getenv( 'ITSOFT_PAPER_REVIEW_PRODUCT_ID' ) ?: 236 );
$target_count = (int) ( getenv( 'ITSOFT_PAPER_REVIEW_COUNT' ) ?: 8 );
$marker     = 'codex-paper-fixture@example.invalid';

if ( '1' === getenv( 'ITSOFT_PAPER_REVIEW_CHECK' ) ) {
	$fixture_count = get_comments( array( 'author_email' => $marker, 'status' => 'all', 'count' => true ) );
	if ( $fixture_count > 0 ) {
		WP_CLI::error( 'Existing local Paper reviews prevent a fresh capture.' );
	}
	WP_CLI::success( 'No local Paper review fixtures exist.' );
	return;
}

$product    = wc_get_product( $product_id );

if ( ! in_array( $target_count, array( 5, 8 ), true ) ) {
	WP_CLI::error( 'Use a fixture count of five or eight.' );
}

$examples = array(
	array( 'Ирина', '2026-11-18', 5, 'Брала ради Access. Открыла рабочую базу из Office 2019, проверила формы и отчёты — всё на месте.' ),
	array( 'Алексей', '2026-11-16', 4, 'В Excel мои таблицы открылись нормально. При установке сначала выбрал другую редакцию. Было бы удобно выделить надпись «Professional Plus» в инструкции.' ),
	array( 'Мария', '2026-11-12', 5, 'Чаще всего пользуюсь Word. Проверила на дипломе: оглавление, сноски и нумерация страниц сохранились.' ),
	array( 'Олег', '2026-11-09', 4, 'Поставил на рабочий ПК. Дольше всего переносил почту в Outlook — к инструкции по активации я бы добавил ссылку про перенос профиля.' ),
	array( 'Наталья', '2026-11-06', 5, 'Готовила презентацию в PowerPoint. Особенно понравилось, что смогла закончить слайды в дороге и открыть их на встрече без интернета.' ),
	array( 'Елена', '2026-11-04', 5, 'В Word сохранились стили и нумерация в моём шаблоне договора.' ),
	array( 'Дмитрий', '2026-11-02', 5, 'В Excel открыл старую книгу с формулами. Всё пересчиталось как раньше.' ),
	array( 'Анна', '2026-10-30', 4, 'В инструкции по активации хотелось бы видеть больше скриншотов. Ключ удалось ввести со второй попытки.' ),
);

if ( ! $product instanceof WC_Product ) {
	WP_CLI::error( sprintf( 'Product %d was not found.', $product_id ) );
}

$existing_real = get_comments(
	[
		'post_id'    => $product_id,
		'status'     => 'approve',
		'type'       => 'review',
		'count'      => false,
		'meta_query' => [],
	]
);

$foreign = array_filter(
	$existing_real,
	static fn( WP_Comment $comment ): bool => $comment->comment_author_email !== $marker
);

if ( $foreign ) {
	WP_CLI::error( 'The selected product already has non-fixture reviews. Choose an empty local product with ITSOFT_PAPER_REVIEW_PRODUCT_ID.' );
}

$fixture = get_comments(
	[
		'post_id'      => $product_id,
		'status'       => 'approve',
		'type'         => 'review',
		'author_email' => $marker,
		'number'       => 20,
	]
);

if ( count( $fixture ) > $target_count ) {
	WP_CLI::error( 'More fixture reviews already exist. Clean up the local fixture before lowering the count.' );
}

for ( $index = count( $fixture ); $index < $target_count; $index++ ) {
	list( $author, $date, $rating, $text ) = $examples[ $index ];
	$date .= ' 12:00:00';
	$comment_id = wp_insert_comment(
		[
			'comment_post_ID'      => $product_id,
			'comment_author'       => $author,
			'comment_author_email' => $marker,
			'comment_content'      => $text,
			'comment_type'         => 'review',
			'comment_approved'     => 1,
			'comment_agent'        => 'itsoft-paper-review-fixture',
			'comment_date'         => $date,
			'comment_date_gmt'     => get_gmt_from_date( $date ),
		]
	);

	if ( ! $comment_id ) {
		WP_CLI::error( sprintf( 'Could not create fixture review %d.', $index ) );
	}

	update_comment_meta( $comment_id, 'rating', $rating );
	update_comment_meta( $comment_id, 'verified', 0 );
}

WC_Comments::clear_transients( $product_id );
wc_delete_product_transients( $product_id );
clean_post_cache( $product_id );
WP_CLI::success( sprintf( '%d Paper review fixtures are ready for product %d.', $target_count, $product_id ) );
