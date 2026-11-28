<?php
/**
 * Editor-managed product package contents required by the WordPress handoff.
 *
 * @package itsoft
 */

defined( 'ABSPATH' ) || exit;

add_action( 'acf/init', 'itsoft_register_product_package_fields' );

/**
 * Register a repeater so each product can expose its own included apps.
 */
function itsoft_register_product_package_fields() {
	if ( ! function_exists( 'acf_add_local_field_group' ) ) {
		return;
	}

	acf_add_local_field_group(
		array(
			'key'         => 'group_itsoft_product_package',
			'title'       => 'Товар — что входит в пакет',
			'fields'      => array(
				array(
					'key'          => 'field_itsoft_product_package_items',
					'label'        => 'Что входит в пакет',
					'name'         => 'itsoft_package_items',
					'type'         => 'repeater',
					'instructions' => 'Добавьте приложения или компоненты, входящие в лицензию. Пустой список на сайте не выводится.',
					'layout'       => 'table',
					'button_label' => 'Добавить приложение',
					'sub_fields'   => array(
						array(
							'key'      => 'field_itsoft_product_package_title',
							'label'    => 'Название',
							'name'     => 'title',
							'type'     => 'text',
							'required' => 1,
						),
						array(
							'key'           => 'field_itsoft_product_package_icon',
							'label'         => 'Иконка',
							'name'          => 'icon',
							'type'          => 'image',
							'required'      => 1,
							'return_format' => 'id',
							'preview_size'  => 'thumbnail',
							'library'       => 'all',
						),
					),
				),
			),
			'location'    => array(
				array(
					array(
						'param'    => 'post_type',
						'operator' => '==',
						'value'    => 'product',
					),
				),
			),
			'menu_order'  => 5,
			'position'    => 'normal',
			'show_in_rest' => 0,
			'active'      => true,
			'description' => 'Редактируемый состав лицензии для блока «Что входит в пакет».',
		)
	);
}
