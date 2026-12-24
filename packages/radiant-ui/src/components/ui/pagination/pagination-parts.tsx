import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiButton, type RuiButtonProps } from '../button';

export type RuiPaginationListProps = JsxElementProps<HTMLUListElement>;

/**
 * The row of page controls. Stamps `<ul class="rui-pagination__list">`.
 *
 * @cssclass rui-pagination__list - Row of page controls.
 */
export function RuiPaginationList({ class: className, ...props }: RuiPaginationListProps) {
	return <ul {...props} class={cx('rui-pagination__list', className as string | undefined)} />;
}

export type RuiPaginationLinkProps = RuiButtonProps & {
	/** The page the reader is on: drawn filled and announced as current. */
	current?: boolean;
};

/**
 * One page control, an `<a href>` or a `<button>`. It goes in an `<li>` of `RuiPaginationList`.
 *
 * @remarks The classes `rui-pagination__link--previous` and `--next` hide the control's `<span>` from sight in the
 * narrow chrome, where the icon stands for it.
 *
 * @cssclass rui-pagination__link - Page, previous or next control.
 */
export function RuiPaginationLink({ current, class: className, ...props }: RuiPaginationLinkProps) {
	const control = {
		variant: current ? 'filled' : 'ghost',
		size: 'sm',
		'aria-current': current ? 'page' : undefined,
		...props,
		class: cx('rui-pagination__link', className as string | undefined),
	} as RuiButtonProps;
	return <RuiButton {...control} />;
}

export type RuiPaginationEllipsisProps = JsxElementProps<HTMLLIElement>;

/**
 * Stands for the pages left out, as an item of `RuiPaginationList`. A screen reader passes over it.
 *
 * @cssclass rui-pagination__ellipsis - Hidden range marker between page numbers.
 */
export function RuiPaginationEllipsis({ class: className, ...props }: RuiPaginationEllipsisProps) {
	return (
		<li {...props} class={cx('rui-pagination__ellipsis', className as string | undefined)} aria-hidden="true">
			…
		</li>
	);
}
