import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiHeadline, type RuiHeadlineAs, type RuiHeadlineProps } from '../headline/headline';

export type RuiEmptyStateProps = JsxElementProps<HTMLDivElement> & {
	/** Draws a dashed frame, for an empty area that something can be added to. Default: `false`. */
	bordered?: boolean;
};

/**
 * What a list, table or search shows when it has nothing: a picture, a title, a sentence and what to do next.
 *
 * @remarks It is not a live region. When a result set becomes empty after a user action, announce that from the
 * region that already reports result counts.
 *
 * @cssclass rui-empty-state - Centered column.
 * @cssclass rui-empty-state--bordered - Dashed frame.
 *
 * @cssprop --rui-empty-state-padding - Inner space. Default: `--space-8`.
 * @cssprop --rui-empty-state-measure - Widest line of text. Default: `28rem`.
 */
export function RuiEmptyState({ bordered = false, class: className, children, ...props }: RuiEmptyStateProps) {
	return (
		<div {...props} class={cx('rui-empty-state', bordered && 'rui-empty-state--bordered', className)}>
			{children}
		</div>
	);
}

/**
 * Icon or illustration above the title. It is hidden from assistive technology, because the title says the same.
 *
 * @cssclass rui-empty-state__media - Decorative media.
 */
export function RuiEmptyStateMedia({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} aria-hidden="true" class={cx('rui-empty-state__media', className)}>
			{children}
		</div>
	);
}

export type RuiEmptyStateTitleProps<Tag extends RuiHeadlineAs = 'h3'> = Omit<RuiHeadlineProps<Tag>, 'size'>;

/**
 * Says what is missing. Set the heading level with `as`. Default: `h3`.
 *
 * @cssclass rui-empty-state__title - Heading.
 */
export function RuiEmptyStateTitle<Tag extends RuiHeadlineAs = 'h3'>(props: RuiEmptyStateTitleProps<Tag>) {
	const { as = 'h3', class: className, children, ...host } = props as RuiEmptyStateTitleProps<RuiHeadlineAs>;

	return (
		<RuiHeadline as={as} size={false} class={cx('rui-empty-state__title', className)} {...host}>
			{children}
		</RuiHeadline>
	);
}

/**
 * One sentence on why it is empty or what will appear here.
 *
 * @cssclass rui-empty-state__description - Supporting text.
 */
export function RuiEmptyStateDescription({
	children,
	class: className,
	...props
}: JsxElementProps<HTMLParagraphElement>) {
	return (
		<p {...props} class={cx('rui-empty-state__description', className)}>
			{children}
		</p>
	);
}

/**
 * The next steps, such as a button that adds the first item.
 *
 * @cssclass rui-empty-state__actions - Row of controls.
 */
export function RuiEmptyStateActions({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-empty-state__actions', className)}>
			{children}
		</div>
	);
}
