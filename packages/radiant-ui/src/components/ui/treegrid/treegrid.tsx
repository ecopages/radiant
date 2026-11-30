import type { JsxCustomElementAttributes, JsxRenderable } from '@ecopages/jsx';
import { treeFromNested } from '@/lib/tree-collection';
import { RuiTreegrid as RuiTreegridElement, type RuiTreegridProps } from './treegrid.script';

export type RuiTreegridRow = {
	/** The row's `data-row-id` and `value`; unique across the whole tree, nested rows included. */
	id: string;
	cells: JsxRenderable[];
	children?: RuiTreegridRow[];
	expanded?: boolean;
};

/**
 * The data rows, flat in reading order, each with its level and position from the tree model.
 *
 * @remarks Rows under a collapsed row render `hidden`, so the markup is right before the host connects.
 */
const TreegridRows = ({ rows }: { rows: RuiTreegridRow[] }) => {
	const tree = treeFromNested(rows);
	const visible = new Set(tree.visible(tree.keys().filter((key) => tree.node(key).item.expanded)));

	return tree.keys().map((key) => {
		const row = tree.node(key).item;
		const depth = tree.level(key) - 1;
		const { index, size } = tree.position(key);
		return (
			<div
				key={row.id}
				class="rui-treegrid__row"
				role="row"
				data-row-id={row.id}
				data-depth={depth}
				style={{ '--rui-treegrid-depth': `${depth}` }}
				aria-level={depth + 1}
				aria-setsize={size}
				aria-posinset={index}
				aria-expanded={tree.isBranch(key) ? (row.expanded ?? false) : undefined}
				hidden={!visible.has(key)}
			>
				{row.cells.map((cell, cellIndex) => (
					<div
						class="rui-treegrid__cell"
						role="gridcell"
						tabindex={-1}
						data-col={cellIndex}
						aria-selected="false"
					>
						{cell}
					</div>
				))}
			</div>
		);
	});
};

/**
 * Treegrid view. Pass `columns` and `rows` for a data-driven grid, or `children`
 * inside the stamped root surface.
 *
 * @cssclass rui-treegrid - Root surface (`role="treegrid"`).
 * @cssclass rui-treegrid__row - Data row (`role="row"`).
 * @cssclass rui-treegrid__row--header - Header row.
 * @cssclass rui-treegrid__cell - Data cell (`role="gridcell"`).
 * @cssclass rui-treegrid__cell--header - Column header cell (`role="columnheader"`).
 *
 * @remarks Stamps `[role="treegrid"]` with `data-ref="root"`. `rows` render flat
 * `[role="row"][data-row-id]` > `[role="gridcell"]` in reading order, each row with `aria-level`,
 * `aria-setsize` and `aria-posinset`, and `hidden` under a collapsed row.
 */
export function RuiTreegrid({
	columns,
	rows,
	label,
	children,
	...props
}: JsxCustomElementAttributes<
	RuiTreegridElement,
	RuiTreegridProps & { columns?: JsxRenderable[]; rows?: RuiTreegridRow[] }
>) {
	const content =
		columns != null && rows != null ? (
			<>
				<div class="rui-treegrid__row rui-treegrid__row--header" role="row">
					{columns.map((column) => (
						<div class="rui-treegrid__cell rui-treegrid__cell--header" role="columnheader">
							{column}
						</div>
					))}
				</div>
				<TreegridRows rows={rows} />
			</>
		) : (
			children
		);

	return (
		<RuiTreegridElement {...props} label={label}>
			<div class="rui-treegrid" data-ref="root" role="treegrid" aria-label={label || undefined}>
				{content}
			</div>
		</RuiTreegridElement>
	);
}
