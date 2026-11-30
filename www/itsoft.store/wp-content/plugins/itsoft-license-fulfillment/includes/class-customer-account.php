<?php

defined( 'ABSPATH' ) || exit;

/**
 * Customer-facing account endpoints and protected license archive.
 */
final class ITSoft_LF_Customer_Account {
	private const ENDPOINT = 'licenses';
	private const ENDPOINT_SCHEMA = '1';
	private const REVEAL_ACTION = 'itsoft_account_reveal_license';
	private const REVEAL_NONCE = 'itsoft_account_license';

	private ITSoft_LF_Inventory_Repository $repository;

	public function __construct( ITSoft_LF_Inventory_Repository $repository ) {
		$this->repository = $repository;
	}

	public function register_hooks(): void {
		add_action( 'init', array( $this, 'register_endpoint' ), 9 );
		add_filter( 'woocommerce_account_menu_items', array( $this, 'filter_menu_items' ) );
		add_action( 'template_redirect', array( $this, 'redirect_address_endpoint' ) );
		add_action( 'woocommerce_account_' . self::ENDPOINT . '_endpoint', array( $this, 'render_endpoint' ) );
		add_action( 'itsoft_account_order_key_controls', array( $this, 'render_order_key_controls' ) );
		add_filter( 'itsoft_account_license_count', array( $this, 'filter_license_count' ), 10, 2 );
		add_action( 'wp_ajax_' . self::REVEAL_ACTION, array( $this, 'reveal_license_value' ) );
	}

	public function register_endpoint(): void {
		add_rewrite_endpoint( self::ENDPOINT, EP_ROOT | EP_PAGES );

		if ( self::ENDPOINT_SCHEMA !== get_option( 'itsoft_lf_account_endpoint_schema' ) ) {
			flush_rewrite_rules( false );
			update_option( 'itsoft_lf_account_endpoint_schema', self::ENDPOINT_SCHEMA, false );
		}
	}

	public function filter_menu_items( array $items ): array {
		unset( $items['downloads'], $items['edit-address'] );

		$labels = array(
			'dashboard'       => 'Обзор',
			'orders'          => 'Мои заказы',
			self::ENDPOINT    => 'Лицензионные ключи',
			'edit-account'    => 'Профиль',
			'customer-logout' => 'Выйти',
		);
		$result = array();

		foreach ( $items as $endpoint => $label ) {
			$result[ $endpoint ] = $labels[ $endpoint ] ?? $label;
			if ( 'orders' === $endpoint ) {
				$result[ self::ENDPOINT ] = $labels[ self::ENDPOINT ];
			}
		}

		if ( ! isset( $result[ self::ENDPOINT ] ) ) {
			$result[ self::ENDPOINT ] = $labels[ self::ENDPOINT ];
		}

		return $result;
	}

	public function redirect_address_endpoint(): void {
		if ( ! function_exists( 'is_account_page' ) || ! is_account_page() || ! is_wc_endpoint_url( 'edit-address' ) ) {
			return;
		}

		wp_safe_redirect( wc_get_account_endpoint_url( 'edit-account' ) );
		exit;
	}

	public function filter_license_count( int $count, int $customer_id ): int {
		if ( $customer_id < 1 ) {
			return 0;
		}

		$order_ids = wc_get_orders(
			array(
				'customer_id' => $customer_id,
				'limit'       => -1,
				'return'      => 'ids',
			)
		);

		return $this->repository->count_assignments_for_orders( $order_ids );
	}

	public function render_endpoint(): void {
		$customer_id = get_current_user_id();
		if ( $customer_id < 1 ) {
			return;
		}

		$entries = $this->get_customer_entries( $customer_id );
		$this->enqueue_archive_interactions();
		?>
		<?php if ( ! $entries ) : ?>
			<div class="account-data-empty account-data-empty--licenses">
				<span class="account-data-empty__icon" aria-hidden="true">
					<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><circle cx="15.5" cy="8.5" r="4.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m12 12-8 8H2v-4l7-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
				</span>
				<h2>Ключей пока нет</h2>
				<p>Ключи появятся после подтверждения оплаты заказа.</p>
				<a class="button" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>">В каталог →</a>
			</div>
		<?php else : ?>
			<section class="account-license-panel" aria-labelledby="account-license-title">
				<h2 id="account-license-title">Доступ к покупке</h2>
				<div class="account-license-panel__list">
					<?php foreach ( $entries as $entry ) : ?>
						<article class="account-license-entry account-license-entry--<?php echo esc_attr( $entry['state'] ); ?>">
							<div class="account-license-entry__product">
								<div class="account-license-entry__image"><?php if ( $entry['image'] ) : ?><?php echo wp_kses_post( $entry['image'] ); ?><?php endif; ?></div>
								<div>
									<h3><?php echo esc_html( $entry['product_name'] ); ?></h3>
									<p>Заказ <a href="<?php echo esc_url( $entry['order_url'] ); ?>">№ <?php echo esc_html( $entry['order_number'] ); ?></a> · <?php echo esc_html( $entry['date'] ); ?></p>
								</div>
							</div>

							<?php $this->render_entry_key( $entry ); ?>
						</article>
					<?php endforeach; ?>
				</div>
			</section>
		<?php endif; ?>
		<?php
	}

	public function render_order_key_controls( WC_Order $order ): void {
		$customer_id = get_current_user_id();
		if ( $customer_id < 1 || (int) $order->get_customer_id() !== $customer_id ) {
			return;
		}

		$entries = $this->get_order_entries( $order );
		if ( ! $entries ) {
			return;
		}

		$this->enqueue_archive_interactions();
		?>
		<section class="account-order-detail__delivery" aria-labelledby="account-order-delivery-title">
			<h2 id="account-order-delivery-title">Получение ключа</h2>
			<p>Данные для активации доступны здесь после оплаты. Копию мы отправим на e-mail заказа.</p>
			<div class="account-license-panel__list">
				<?php foreach ( $entries as $entry ) : ?>
					<div class="account-license-entry">
						<?php if ( count( $entries ) > 1 ) : ?>
							<h3><?php echo esc_html( $entry['product_name'] ); ?></h3>
						<?php endif; ?>
						<?php $this->render_entry_key( $entry ); ?>
					</div>
				<?php endforeach; ?>
			</div>
		</section>
		<?php
	}

	private function render_entry_key( array $entry ): void {
		if ( 'issued' !== $entry['state'] ) {
			?>
			<div class="account-license-entry__pending">
				<strong>Ключ готовится к выдаче</strong>
				<span>Он появится здесь после подтверждения оплаты.</span>
			</div>
			<?php
			return;
		}
		?>
		<div class="account-license-entry__control" data-account-license-control data-state="hidden">
			<code data-account-license-value><?php echo esc_html( $entry['masked'] ); ?></code>
			<div class="account-license-entry__actions">
				<button type="button" data-account-license-action data-assignment-id="<?php echo esc_attr( (string) $entry['assignment_id'] ); ?>" aria-expanded="false">Показать ключ</button>
				<a href="<?php echo esc_url( home_url( '/download/' ) ); ?>">Активация →</a>
			</div>
			<div class="account-license-entry__copied" data-account-license-copied hidden>
				<strong>Ключ скопирован</strong>
				<span>Вставьте его в окне активации программы.</span>
			</div>
			<p class="account-license-entry__error" data-account-license-error role="alert" hidden></p>
		</div>
		<?php
	}

	/**
	 * Returns a decrypted key only after CSRF and ownership checks.
	 */
	public function reveal_license_value(): void {
		check_ajax_referer( self::REVEAL_NONCE, 'nonce' );

		$customer_id  = get_current_user_id();
		$assignment_id = isset( $_POST['assignment_id'] ) ? absint( wp_unslash( $_POST['assignment_id'] ) ) : 0;
		if ( $customer_id < 1 || $assignment_id < 1 ) {
			wp_send_json_error( array( 'message' => 'Ключ недоступен.' ), 403 );
		}

		$assignment = $this->find_owned_assignment( $customer_id, $assignment_id );
		if ( ! $assignment ) {
			wp_send_json_error( array( 'message' => 'Ключ недоступен.' ), 403 );
		}

		try {
			$value = $this->repository->decrypt_assignment( $assignment );
		} catch ( Throwable $exception ) {
			wp_send_json_error( array( 'message' => 'Не удалось открыть ключ. Обратитесь в поддержку.' ), 500 );
		}

		wp_send_json_success( array( 'value' => $value ) );
	}

	/**
	 * @return array<int,array<string,mixed>>
	 */
	private function get_customer_entries( int $customer_id ): array {
		$orders = wc_get_orders(
			array(
				'customer_id' => $customer_id,
				'limit'       => 100,
				'orderby'     => 'date',
				'order'       => 'DESC',
			)
		);
		$entries = array();

		foreach ( $orders as $order ) {
			if ( ! $order instanceof WC_Order || (int) $order->get_customer_id() !== $customer_id ) {
				continue;
			}

			array_push( $entries, ...$this->get_order_entries( $order ) );
		}

		return $entries;
	}

	private function get_order_entries( WC_Order $order ): array {
		$entries = array();
		foreach ( $order->get_items() as $item_id => $item ) {
			$product     = $item->get_product();
			$product_id  = $product ? (int) $product->get_id() : (int) $item->get_product_id();
			$assignments = $this->repository->get_assignments_for_item( (int) $item_id );
			$image       = $product ? $product->get_image( 'woocommerce_thumbnail', array( 'loading' => 'lazy' ) ) : '';

			foreach ( $assignments as $assignment ) {
				$entries[] = $this->make_entry( $order, $item, $image, 'issued', (string) $assignment->masked_value, (int) $assignment->id );
			}

			if ( ! $assignments && $product_id > 0 && $this->repository->resolve_product_mapping( $product_id ) ) {
				$entries[] = $this->make_entry( $order, $item, $image, 'pending', '', 0 );
			}
		}

		return $entries;
	}

	private function find_owned_assignment( int $customer_id, int $assignment_id ): ?object {
		$assignment = $this->repository->get_assignment( $assignment_id );
		if ( ! $assignment ) {
			return null;
		}

		$order = wc_get_order( (int) $assignment->order_id );
		if ( ! $order instanceof WC_Order || (int) $order->get_customer_id() !== $customer_id ) {
			return null;
		}

		$item = $order->get_item( (int) $assignment->order_item_id );
		return $item instanceof WC_Order_Item_Product ? $assignment : null;
	}

	private function make_entry( WC_Order $order, WC_Order_Item_Product $item, string $image, string $state, string $masked, int $assignment_id ): array {
		$date = $order->get_date_created();

		return array(
			'state'         => $state,
			'product_name'  => $item->get_name(),
			'image'         => $image,
			'order_number'  => $order->get_order_number(),
			'order_url'     => $order->get_view_order_url(),
			'date'          => $date ? wc_format_datetime( $date, 'j F Y' ) : '',
			'masked'        => $masked,
			'assignment_id' => $assignment_id,
		);
	}

	private function enqueue_archive_interactions(): void {
		$config = wp_json_encode(
			array(
				'ajaxUrl' => admin_url( 'admin-ajax.php' ),
				'action'  => self::REVEAL_ACTION,
				'nonce'   => wp_create_nonce( self::REVEAL_NONCE ),
			)
		);

		$script = <<<'JS'
(function () {
	'use strict';
	var config = __ITSOFT_LICENSE_CONFIG__;
	function fallbackCopy(value) {
		return new Promise(function (resolve, reject) {
			var area = document.createElement('textarea');
			area.value = value;
			area.setAttribute('readonly', '');
			area.style.position = 'fixed';
			area.style.opacity = '0';
			document.body.appendChild(area);
			area.select();
			try { document.execCommand('copy') ? resolve() : reject(new Error('copy')); }
			catch (error) { reject(error); }
			area.remove();
		});
	}
	function copyText(value) {
		if (navigator.clipboard && window.isSecureContext) {
			return navigator.clipboard.writeText(value).catch(function () { return fallbackCopy(value); });
		}
		return fallbackCopy(value);
	}
	function init(control) {
		var button = control.querySelector('[data-account-license-action]');
		var valueNode = control.querySelector('[data-account-license-value]');
		var copied = control.querySelector('[data-account-license-copied]');
		var errorNode = control.querySelector('[data-account-license-error]');
		var value = '';
		if (!button || !valueNode) return;
		button.addEventListener('click', function () {
			errorNode.hidden = true;
			button.disabled = true;
			if (!value) {
				button.textContent = 'Открываем…';
				var body = new URLSearchParams({ action: config.action, nonce: config.nonce, assignment_id: button.dataset.assignmentId });
				fetch(config.ajaxUrl, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: body.toString() })
					.then(function (response) { return response.json(); })
					.then(function (result) {
						if (!result.success || !result.data || !result.data.value) throw new Error(result.data && result.data.message ? result.data.message : 'Ключ недоступен.');
						value = result.data.value;
						valueNode.textContent = value;
						control.dataset.state = 'revealed';
						button.setAttribute('aria-expanded', 'true');
						button.textContent = 'Скопировать ключ';
					})
					.catch(function (error) { errorNode.textContent = error.message || 'Не удалось открыть ключ.'; errorNode.hidden = false; button.textContent = 'Показать ключ'; })
					.finally(function () { button.disabled = false; });
				return;
			}
			copyText(value).then(function () {
				control.dataset.state = 'copied';
				button.textContent = 'Скопировано';
				copied.hidden = false;
			}).catch(function () {
				errorNode.textContent = 'Не удалось скопировать. Выделите ключ вручную.';
				errorNode.hidden = false;
			}).finally(function () { button.disabled = false; });
		});
	}
	document.addEventListener('DOMContentLoaded', function () {
		document.querySelectorAll('[data-account-license-control]').forEach(init);
	});
}());
JS;
		wp_add_inline_script( 'itsoft-account', str_replace( '__ITSOFT_LICENSE_CONFIG__', (string) $config, $script ), 'after' );
	}
}
