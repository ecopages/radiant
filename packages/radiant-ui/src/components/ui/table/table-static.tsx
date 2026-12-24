import type { JsxElementProps } from '@ecopages/jsx';
import type { JSX } from '@ecopages/jsx/jsx-runtime';
import { cx } from '@/lib/cx';

/**
 * A native table with the look of `RuiTable`, for values that are only read: no element, no script, no keyboard grid.
 *
 * @remarks Every part states its table role, so a layout that changes the `display` of a part keeps the table that a
 * screen reader hears. Use `RuiTable` for rows that are selected, sorted or acted on.
 *
 * @cssclass rui-table - The table (`<table>`).
 * @cssclass rui-table--static - A table with no element behind it.
 */
export function RuiStaticTable({ class: className, ...props }: JsxElementProps<HTMLTableElement>) {
	return <table {...props} class={cx('rui-table rui-table--static', className)} role="table" />;
}

/** The border and corners around a `RuiStaticTable`, which scrolls sideways when the table is wider. */
export function RuiStaticTableFrame({ class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return <div {...props} class={cx('rui-table-frame', className)} />;
}

/** Name of the table. The first child of `RuiStaticTable`. */
export function RuiStaticTableCaption({ class: className, ...props }: JsxElementProps<HTMLElement>) {
	return <caption {...props} class={cx('rui-table__caption', className)} />;
}

/** The row of column headers. */
export function RuiStaticTableHeader({ children, class: className, ...props }: JsxElementProps<HTMLElement>) {
	return (
		<thead {...props} class={cx('rui-table__header', className)} role="rowgroup">
			<RuiStaticTableRow>{children}</RuiStaticTableRow>
		</thead>
	);
}

/** A group of rows. A table may have several. */
export function RuiStaticTableBody({ class: className, ...props }: JsxElementProps<HTMLElement>) {
	return <tbody {...props} class={cx('rui-table__body', className)} role="rowgroup" />;
}

export function RuiStaticTableRow({ class: className, ...props }: JsxElementProps<HTMLTableRowElement>) {
	return <tr {...props} class={cx('rui-table__row', className)} role="row" />;
}

/** Header of a column. */
export function RuiStaticTableColumn({ class: className, ...props }: JSX.IntrinsicElements['th']) {
	return <th scope="col" {...props} class={cx('rui-table__column', className as string)} role="columnheader" />;
}

/** Header of a row. With `scope="rowgroup"`, the title of a `RuiStaticTableBody`. */
export function RuiStaticTableRowHeader({ class: className, ...props }: JSX.IntrinsicElements['th']) {
	return (
		<th
			scope="row"
			{...props}
			class={cx('rui-table__cell rui-table__row-header', className as string)}
			role="rowheader"
		/>
	);
}

export function RuiStaticTableCell({ class: className, ...props }: JSX.IntrinsicElements['td']) {
	return <td {...props} class={cx('rui-table__cell', className as string)} role="cell" />;
}
