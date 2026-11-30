import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, event, onEvent, onUpdated, prop } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createRovingController } from '../../../controllers/roving-controller';
import { logicalArrowKey } from '../../../controllers/direction';
import {
	readTreeHierarchy,
	syncTreeExpanded,
	visibleTreeItems,
	type TreeHierarchyRoles,
} from '../../../controllers/tree-hierarchy';

export type RuiTreegridProps = {
	label?: string;
	/** Selected row `data-row-id`. */
	value?: string;
};

export type RuiTreegridChangeDetail = {
	rowId: string;
	columnIndex: number;
};

const ROWS: TreeHierarchyRoles = { item: '[role="row"][data-row-id]' };

type TreegridCellContext = {
	cell: HTMLElement;
	columnIndex: number;
	row: HTMLElement;
	rowCells: HTMLElement[];
	visibleRows: HTMLElement[];
};

/**
 * `<rui-treegrid>` — hierarchical grid with cell-only keyboard navigation.
 *
 * The custom element is a behavior host: it does not render rows. Import the script
 * and place light-DOM children that match the contract below, or use `RuiTreegrid`
 * with `columns` / `rows` or authored children inside the root surface.
 *
 * Expand/collapse with ArrowRight/ArrowLeft only from the first cell of a row
 * (APG cell-only focus). Enter or click on that cell toggles expansion; Space activates.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[role="treegrid"]` — root surface. The view sets `aria-label`.
 * - `[role="row"][data-row-id]` — data row. Rows are flat siblings in reading order, each child row after its
 *   parent, directly in the treegrid or in one `[role="rowgroup"]`.
 * - `[role="gridcell"]` — direct child of a data row. Host sets `aria-selected` and
 *   roving `tabIndex`.
 *
 * Per row:
 * - `data-row-id` — row identity for `value` and `rui-change`.
 * - `aria-level` — 1-based depth, default `1`. A row's parent is the nearest row before it with a lower level.
 * - Host writes `aria-setsize` and `aria-posinset` (the row's place among the rows of its parent), and
 *   `data-depth` (the row's level minus one) with `--rui-treegrid-depth` for the default stylesheet.
 *
 * Optional (expandable rows):
 * - `aria-expanded` on a data row — marks it a branch. The host sets `hidden` on every row under a collapsed
 *   one and responds to ArrowRight/Left from the first cell, Enter, click, and `*`.
 *
 * Header rows (`[role="row"]` without `data-row-id`) and `[role="columnheader"]`
 * cells are presentation-only; the host does not query them for behavior.
 *
 * Do not set `aria-selected` or `tabIndex` on gridcells, or `hidden` on data rows — the host owns those.
 *
 * Nested hosts: none.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/
 * @element rui-treegrid
 * @attr {string} label - Accessible name for the treegrid (applied on `[role="treegrid"]` by the view).
 * @attr {string} value - Selected row `data-row-id`. Default: `''`.
 * @cssprop --rui-treegrid-indent - Inline indentation added for each nested row level. Override on `.rui-treegrid`. Default: `1rem`.
 * @fires rui-change - Emitted with `{ rowId, columnIndex }` when a cell activates.
 *
 * @remarks
 * Minimum tree: `[role="treegrid"]` > `[role="row"][data-row-id]` > `[role="gridcell"]`;
 * child rows follow their parent as siblings with a higher `aria-level`. Rows nested in a
 * `[role="rowgroup"]` inside another rowgroup are not read as children: ARIA gives such rows no level.
 * BEM classes live on the `RuiTreegrid` view; the host never queries them.
 */
@customElement('rui-treegrid')
export class RuiTreegrid extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiTreegridProps;

	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, reflect: true, defaultValue: '' }) value: string;

	@event({ name: 'rui-change', bubbles: true, composed: true })
	changeEvent: EventEmitter<RuiTreegridChangeDetail>;

	private readonly roving = createRovingController(this, {
		getItems: () => this.getVisibleCells(),
		getTarget: (): HTMLElement => this,
		orientation: 'none',
	});

	/** @remarks Rows added or removed after connecting get their hierarchy and visibility like the first ones. */
	constructor() {
		super();
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true },
			onMutate: () => {
				this.syncHierarchy();
				this.syncSelection(this.roving.getActive());
			},
		});
	}

	private getDataRows(): HTMLElement[] {
		return Array.from(this.querySelectorAll<HTMLElement>(ROWS.item));
	}

	private getVisibleRows(): HTMLElement[] {
		return visibleTreeItems(readTreeHierarchy(this, ROWS));
	}

	private getRowCells(row: HTMLElement): HTMLElement[] {
		return Array.from(row.children).filter(
			(child): child is HTMLElement => child instanceof HTMLElement && child.getAttribute('role') === 'gridcell',
		);
	}

	private getVisibleCells(): HTMLElement[] {
		return this.getVisibleRows().flatMap((row) => this.getRowCells(row));
	}

	private getParentRow(row: HTMLElement): HTMLElement | null {
		return readTreeHierarchy(this, ROWS).parent(row);
	}

	/**
	 * Writes each row's place in the hierarchy, read from the flat rows and their `aria-level`.
	 *
	 * @remarks `aria-level` stays as authored: it is the input, and rows that move later read it again.
	 */
	private syncHierarchy(): void {
		const tree = readTreeHierarchy(this, ROWS);
		for (const row of tree.keys()) {
			const level = tree.level(row);
			const { index, size } = tree.position(row);
			row.setAttribute('aria-setsize', String(size));
			row.setAttribute('aria-posinset', String(index));
			row.setAttribute('data-depth', String(level - 1));
			row.style.setProperty('--rui-treegrid-depth', String(level - 1));
		}
		syncTreeExpanded(tree, ROWS);
	}

	/** Writes `aria-selected` and moves the tab stop to `preferred`, else to the selected row's cell. */
	private syncSelection(preferred?: HTMLElement | null): void {
		const cells = this.getVisibleCells();
		let active: HTMLElement | undefined;

		for (const row of this.getDataRows()) {
			const rowId = row.getAttribute('data-row-id') ?? '';
			const selected = Boolean(this.value) && rowId === this.value;
			for (const cell of this.getRowCells(row)) {
				cell.setAttribute('aria-selected', String(selected));
				if (selected) {
					if (cells.includes(cell)) {
						active = cell;
					}
				}
			}
		}

		this.roving.sync(preferred ?? active);
	}

	protected override onConnected(): void {
		this.syncHierarchy();
		this.syncSelection();
	}

	@onUpdated('value')
	onValueUpdated(): void {
		this.syncSelection();
	}

	private setExpanded(row: HTMLElement, expanded: boolean): void {
		row.setAttribute('aria-expanded', String(expanded));
		syncTreeExpanded(readTreeHierarchy(this, ROWS), ROWS);
	}

	private activateCell(cell: HTMLElement): void {
		const row = cell.closest<HTMLElement>('[role="row"][data-row-id]');
		if (!row) {
			return;
		}

		const rowId = row.getAttribute('data-row-id') ?? '';
		const columnIndex = this.getRowCells(row).indexOf(cell);
		this.value = rowId;
		this.syncSelection();
		this.changeEvent.emit({ rowId, columnIndex });
		cell.focus();
	}

	private focusCell(row: HTMLElement, columnIndex: number): void {
		const rows = this.getVisibleRows();
		const rowIndex = rows.indexOf(row);
		if (rowIndex < 0) {
			return;
		}

		const rowCells = this.getRowCells(row);
		this.roving.focus(rowCells[Math.min(Math.max(0, columnIndex), rowCells.length - 1)]);
	}

	@onEvent({ selector: '[role="gridcell"]', type: 'click' })
	onCellClick(event: Event): void {
		const cell = (event.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]');
		if (!cell || !this.contains(cell)) {
			return;
		}

		const row = cell.closest<HTMLElement>('[role="row"][data-row-id]');
		if (row) {
			const isFirstCell = this.getRowCells(row).indexOf(cell) === 0;
			if (isFirstCell && row.hasAttribute('aria-expanded')) {
				this.setExpanded(row, row.getAttribute('aria-expanded') !== 'true');
			}
		}

		this.activateCell(cell);
	}

	/**
	 * @remarks APG cell-only expansion: ArrowRight/Left and Enter on the first cell of an
	 * expandable row toggle expansion; other cells navigate or activate only.
	 */
	@onEvent({ selector: '[role="gridcell"]', type: 'keydown' })
	onCellKeydown(event: KeyboardEvent): void {
		const cell = (event.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]');
		const row = cell?.closest<HTMLElement>('[role="row"][data-row-id]');
		if (!cell || !row) return;
		const context = this.createCellContext(cell, row);
		const handler = this.cellKeyHandlers[logicalArrowKey(event.key, this)];
		if (!handler) return;
		event.preventDefault();
		handler.call(this, context);
	}

	private readonly cellKeyHandlers: Record<string, (context: TreegridCellContext) => void> = {
		ArrowRight: this.moveRight,
		ArrowLeft: this.moveLeft,
		ArrowDown: this.moveDown,
		ArrowUp: this.moveUp,
		Home: this.focusFirstCell,
		End: this.focusLastCell,
		'*': this.expandAllRows,
		Enter: this.toggleOrActivateCell,
		' ': this.activateContextCell,
	};

	private createCellContext(cell: HTMLElement, row: HTMLElement): TreegridCellContext {
		return {
			cell,
			columnIndex: this.getRowCells(row).indexOf(cell),
			row,
			rowCells: this.getRowCells(row),
			visibleRows: this.getVisibleRows(),
		};
	}

	private moveRight(context: TreegridCellContext): void {
		if (this.setExpandedFromFirstCell(context, true)) return;
		if (context.columnIndex < context.rowCells.length - 1) this.focusCell(context.row, context.columnIndex + 1);
	}

	private moveLeft(context: TreegridCellContext): void {
		if (this.setExpandedFromFirstCell(context, false)) return;
		if (context.columnIndex > 0) {
			this.focusCell(context.row, context.columnIndex - 1);
			return;
		}
		const parent = this.getParentRow(context.row);
		if (parent) this.focusCell(parent, 0);
	}

	private moveDown(context: TreegridCellContext): void {
		this.focusAdjacentRow(context, 1);
	}

	private moveUp(context: TreegridCellContext): void {
		this.focusAdjacentRow(context, -1);
	}

	private focusAdjacentRow(context: TreegridCellContext, direction: 1 | -1): void {
		const index = context.visibleRows.indexOf(context.row);
		const row = context.visibleRows[index + direction];
		if (row) this.focusCell(row, context.columnIndex);
	}

	private focusFirstCell(context: TreegridCellContext): void {
		this.focusCell(context.row, 0);
	}

	private focusLastCell(context: TreegridCellContext): void {
		this.focusCell(context.row, context.rowCells.length - 1);
	}

	private expandAllRows(): void {
		const tree = readTreeHierarchy(this, ROWS);
		for (const row of tree.keys()) if (row.hasAttribute('aria-expanded')) row.setAttribute('aria-expanded', 'true');
		syncTreeExpanded(tree, ROWS);
		this.syncSelection();
	}

	private toggleOrActivateCell(context: TreegridCellContext): void {
		if (this.toggleExpansionFromFirstCell(context)) return;
		this.activateCell(context.cell);
	}

	private activateContextCell(context: TreegridCellContext): void {
		this.activateCell(context.cell);
	}

	private setExpandedFromFirstCell(context: TreegridCellContext, expanded: boolean): boolean {
		const isExpanded = context.row.getAttribute('aria-expanded') === 'true';
		if (context.columnIndex !== 0 || !context.row.hasAttribute('aria-expanded') || isExpanded === expanded)
			return false;
		this.setExpanded(context.row, expanded);
		this.syncSelection();
		return true;
	}

	private toggleExpansionFromFirstCell(context: TreegridCellContext): boolean {
		if (context.columnIndex !== 0 || !context.row.hasAttribute('aria-expanded')) return false;
		this.setExpanded(context.row, context.row.getAttribute('aria-expanded') !== 'true');
		this.syncSelection();
		return true;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-treegrid': RuiTreegrid;
	}
}
