import type { JsxCustomElementAttributes, JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import {
	RuiMenuButtonContent,
	RuiMenuButtonItem,
	RuiMenuButtonSubmenuContent,
	type RuiMenuButtonContentProps,
	type RuiMenuButtonItemProps,
	type RuiMenuButtonSubmenuContentProps,
} from '../menu-button/menu-button';
import { RuiSeparator } from '../separator';
import { renderMenuEntries, type RuiMenuEntry } from '../shared/menu-entry';
import { RuiContextMenu as RuiContextMenuElement, type RuiContextMenuProps } from './context-menu.script';

/**
 * The area the menu belongs to. Stamps `data-ref="region"`.
 *
 * @cssclass rui-context-menu__region - Area that opens the menu.
 */
export function RuiContextMenuRegion({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} data-ref="region" class={cx('rui-context-menu__region', className)}>
			{children}
		</div>
	);
}

/** Popup menu surface, with the look of a menu button's. Stamps `data-ref="menu"` and `role="menu"`. */
export function RuiContextMenuContent(props: RuiMenuButtonContentProps) {
	return <RuiMenuButtonContent hidden {...props} />;
}

/** Action item inside `RuiContextMenuContent`. */
export function RuiContextMenuItem(props: RuiMenuButtonItemProps) {
	return <RuiMenuButtonItem {...props} />;
}

/** Nested menu surface; place it right after its branch item. */
export function RuiContextMenuSubmenuContent(props: RuiMenuButtonSubmenuContentProps) {
	return <RuiMenuButtonSubmenuContent {...props} />;
}

/**
 * Importable JSX helper around `<rui-context-menu>`.
 *
 * With `items`, the children are the region and the menu is built for you. Without it, compose `RuiContextMenuRegion`
 * and `RuiContextMenuContent`.
 *
 * @cssclass rui-context-menu - Host.
 */
export function RuiContextMenu({
	items,
	label,
	children,
	class: className,
	...props
}: JsxCustomElementAttributes<
	RuiContextMenuElement,
	RuiContextMenuProps & {
		items?: RuiMenuEntry[];
		/** Accessible name of the menu built from `items`. */
		label?: string;
	}
>) {
	return (
		<RuiContextMenuElement {...props} class={cx('rui-context-menu', className)}>
			{items ? (
				<>
					<RuiContextMenuRegion>{children}</RuiContextMenuRegion>
					<RuiContextMenuContent aria-label={label}>
						{renderMenuEntries(items, {
							Item: (itemProps) => <RuiContextMenuItem {...itemProps} />,
							Submenu: (submenuProps) => <RuiContextMenuSubmenuContent {...submenuProps} />,
							Separator: (separatorProps) => <RuiSeparator key={separatorProps.id} />,
						})}
					</RuiContextMenuContent>
				</>
			) : (
				children
			)}
		</RuiContextMenuElement>
	);
}
