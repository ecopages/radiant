import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { Intrinsic, type IntrinsicTag } from '@/lib/intrinsic';

export type RuiItemVariant = 'plain' | 'outlined' | 'filled';
export type RuiItemAs = Extract<IntrinsicTag, 'div' | 'li' | 'article'>;

/**
 * A list of items. Stamps `<ul role="list">`, so give each `RuiItem` in it `as="li"`.
 *
 * @cssclass rui-item-group - List root.
 * @cssclass rui-item-group--divided - A line between the items.
 */
export function RuiItemGroup({
	divided = false,
	children,
	class: className,
	...props
}: JsxElementProps<HTMLUListElement> & {
	/** Draws a line between the items. Default: `false`. */
	divided?: boolean;
}) {
	return (
		<ul {...props} role="list" class={cx('rui-item-group', divided && 'rui-item-group--divided', className)}>
			{children}
		</ul>
	);
}

export type RuiItemProps<Tag extends RuiItemAs = 'div'> = JsxElementProps<HTMLElementTagNameMap[Tag]> & {
	/** Root element. Default: `div`. Use `li` inside `RuiItemGroup`. */
	as?: Tag;
	/** How the row separates from the page. Default: `plain`. */
	variant?: RuiItemVariant;
	/** Makes the whole row a target for the link in its title. Default: `false`. */
	interactive?: boolean;
};

/**
 * One row about one thing: media, a title with a description, and actions, each optional.
 *
 * @remarks
 * `interactive` stretches the link inside `RuiItemTitle` over the row. Buttons and links anywhere else in the row stay
 * above it and work alone.
 *
 * @cssclass rui-item - Row root.
 * @cssclass rui-item--plain - No border and no surface.
 * @cssclass rui-item--outlined - Border.
 * @cssclass rui-item--filled - Tinted surface.
 * @cssclass rui-item--interactive - The title's link covers the row.
 *
 * @cssprop --rui-item-surface - Row background.
 * @cssprop --rui-item-border - Border color.
 * @cssprop --rui-item-radius - Corner radius. Default: `--radius-container`.
 * @cssprop --rui-item-padding - Space between the edge and the content. Default: `--space-3`.
 * @cssprop --rui-item-gap - Space between media, text and actions. Default: `--space-3`.
 */
export function RuiItem<Tag extends RuiItemAs = 'div'>(props: RuiItemProps<Tag>) {
	const {
		as = 'div',
		variant = 'plain',
		interactive = false,
		class: className,
		children,
		...host
	} = props as RuiItemProps<RuiItemAs>;

	return (
		<Intrinsic
			as={as}
			{...host}
			class={cx('rui-item', `rui-item--${variant}`, interactive && 'rui-item--interactive', className)}
		>
			{children}
		</Intrinsic>
	);
}

export type RuiItemPartProps = JsxElementProps<HTMLDivElement>;

/**
 * Avatar, icon or thumbnail at the start of the row.
 *
 * @cssclass rui-item__media - Media region.
 */
export function RuiItemMedia({ children, class: className, ...props }: RuiItemPartProps) {
	return (
		<div {...props} class={cx('rui-item__media', className)}>
			{children}
		</div>
	);
}

/**
 * Title and description. It takes the space the media and actions leave.
 *
 * @cssclass rui-item__content - Text region.
 */
export function RuiItemContent({ children, class: className, ...props }: RuiItemPartProps) {
	return (
		<div {...props} class={cx('rui-item__content', className)}>
			{children}
		</div>
	);
}

/**
 * Name of the thing the row is about.
 *
 * @cssclass rui-item__title - Row title.
 */
export function RuiItemTitle({ children, class: className, ...props }: RuiItemPartProps) {
	return (
		<div {...props} class={cx('rui-item__title', className)}>
			{children}
		</div>
	);
}

/**
 * Supporting text under the title.
 *
 * @cssclass rui-item__description - Supporting text.
 */
export function RuiItemDescription({ children, class: className, ...props }: JsxElementProps<HTMLParagraphElement>) {
	return (
		<p {...props} class={cx('rui-item__description', className)}>
			{children}
		</p>
	);
}

/**
 * Buttons, a switch or a badge at the end of the row.
 *
 * @cssclass rui-item__actions - Trailing controls.
 */
export function RuiItemActions({ children, class: className, ...props }: RuiItemPartProps) {
	return (
		<div {...props} class={cx('rui-item__actions', className)}>
			{children}
		</div>
	);
}
