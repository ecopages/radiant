import type { JsxCustomElementAttributes, JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import {
	RuiDialogActions,
	RuiDialogBody,
	RuiDialogClose,
	RuiDialogTitle,
	type RuiDialogActionsProps,
	type RuiDialogBodyProps,
	type RuiDialogCloseProps,
	type RuiDialogTitleProps,
} from '../dialog/dialog';
import { DRAWER_DEFAULT_SIDE, RuiDrawer as RuiDrawerElement, type RuiDrawerProps } from './drawer.script';

export type RuiDrawerTitleProps = RuiDialogTitleProps;

/**
 * Visible name of the drawer.
 *
 * @cssclass rui-drawer__title - Drawer title; `aria-labelledby` target.
 *
 * @remarks Stamps `[data-dialog-title]`.
 */
export function RuiDrawerTitle({ class: className, ...props }: RuiDrawerTitleProps) {
	return <RuiDialogTitle {...props} class={cx('rui-drawer__title', className)} />;
}

export type RuiDrawerBodyProps = RuiDialogBodyProps;

/**
 * Drawer content, which scrolls when it does not fit.
 *
 * @cssclass rui-drawer__body - Scrolling content; `aria-describedby` target.
 *
 * @remarks Stamps `[data-dialog-body]`.
 */
export function RuiDrawerBody({ class: className, ...props }: RuiDrawerBodyProps) {
	return <RuiDialogBody {...props} class={cx('rui-drawer__body', className)} />;
}

export type RuiDrawerActionsProps = RuiDialogActionsProps;

/**
 * Row of buttons that stays below the content.
 *
 * @cssclass rui-drawer__actions - Action row at the end of the panel.
 *
 * @remarks Stamps `[data-dialog-actions]`.
 */
export function RuiDrawerActions({ class: className, ...props }: RuiDrawerActionsProps) {
	return <RuiDialogActions {...props} class={cx('rui-drawer__actions', className)} />;
}

export type RuiDrawerCloseProps = RuiDialogCloseProps;

/**
 * Close control. Without children it is the corner icon button; with children, a ghost button for the action row.
 *
 * @remarks Stamps `[data-dialog-close]`.
 */
export function RuiDrawerClose(props: RuiDrawerCloseProps) {
	return <RuiDialogClose {...props} />;
}

export type RuiDrawerHandleProps = Omit<JsxElementProps<HTMLDivElement>, 'children'>;

/**
 * Bar along the drawer's free edge that closes it when dragged. Pointer only: keep another way to close.
 * Place it directly inside `RuiDrawer`.
 *
 * @cssclass rui-drawer__handle - Drag area with the visible bar.
 *
 * @remarks Stamps `data-ref="drag-handle"`.
 */
export function RuiDrawerHandle({ class: className, ...props }: RuiDrawerHandleProps) {
	return <div {...props} data-ref="drag-handle" class={cx('rui-drawer__handle', className)} aria-hidden="true"></div>;
}

export type RuiDrawerViewProps = JsxCustomElementAttributes<RuiDrawerElement, RuiDrawerProps>;

/**
 * Drawer view: compose `RuiDrawerHandle`, `RuiDrawerClose`, `RuiDrawerTitle`, `RuiDrawerBody` and `RuiDrawerActions`
 * as children.
 *
 * @cssclass rui-drawer - Fixed wrapper of the backdrop and the panel.
 * @cssclass rui-drawer__backdrop - Scrim behind the panel.
 * @cssclass rui-drawer__surface - The panel.
 *
 * @remarks Stamps `data-ref="root"`, `data-ref="backdrop"` and `data-ref="dialog"`.
 */
export function RuiDrawer({ children, open, side = DRAWER_DEFAULT_SIDE, ...props }: RuiDrawerViewProps) {
	return (
		<RuiDrawerElement {...props} open={open} side={side}>
			<div data-ref="root" class="rui-drawer" data-side={side} hidden={open ? undefined : true}>
				<div data-ref="backdrop" class="rui-drawer__backdrop"></div>
				<div data-ref="dialog" class="rui-drawer__surface" tabindex={-1} role="dialog" aria-modal="true">
					{children}
				</div>
			</div>
		</RuiDrawerElement>
	);
}
