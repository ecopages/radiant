import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, event, onEvent, onUpdated, prop } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import type { RuiCheckbox } from '../checkbox/checkbox.script';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createRovingController } from '../../../controllers/roving-controller';
import { createSelectionController } from '../../../controllers/selection-controller';
import { selectAllState } from '@/lib/selection';
import { logicalArrowKey } from '../../../controllers/direction';

export type RuiTableSelectionMode = 'none' | 'single' | 'multiple';
export type RuiTableSortDirection = 'ascending' | 'descending';

export type RuiTableProps = {
	label?: string;
	ariaBusy?: 'true' | 'false';
	selectionMode?: RuiTableSelectionMode;
	/** Selected row ids. The attribute is comma-separated. */
	value?: ViewMultiValue;
	sortColumn?: string;
	sortDirection?: RuiTableSortDirection;
};

export type RuiTableChangeDetail = { value: string[] };
export type RuiTableSortChangeDetail = { column: string; direction: RuiTableSortDirection };
export type RuiTableRowActionDetail = { rowId: string };

/**
 * `<rui-table>` — keyboard-navigable table with optional row selection and sorting.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiTable` view helpers which stamp the same targets.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-table-row]` — data row. Host sets `aria-selected` when `selection-mode` is not `none`.
 * - `[data-table-cell]` — cell, direct child of a row. Host applies roving `tabIndex`.
 *   When `selection-mode` is `single` or `multiple`, a click on a non-interactive cell
 *   selects that row. There is no separate prop for click-to-select.
 *   Space toggles selection. In `multiple` mode, Shift+click and Shift+ArrowUp/Down select the range from
 *   the last row chosen or toggled, and Ctrl/Cmd+A selects every enabled row. Nested controls (`button`, `input`, `a[href]`,
 *   `rui-checkbox`, …) do not select. Double-click and Enter activate
 *   `data-table-actionable` rows (`rui-row-action`).
 *
 * Per row:
 * - `data-table-row` — row id (selection and `rui-row-action` identity).
 * - `data-table-actionable` — enables Enter / double-click row activation.
 * - `hidden`, `aria-disabled="true"` — exclude from selection and keyboard movement.
 *
 * Per column header:
 * - `[data-table-column]` — column header region. Host sets `aria-sort` when `sort-column` matches.
 * - `[data-table-sort]` — sort button inside a sortable column. Click updates `sort-column`,
 *   `sort-direction`, and `aria-sort`, then emits `rui-sort-change`. The host does not
 *   reorder rows.
 *
 * Optional:
 * - `rui-checkbox[data-table-select-row]` — per-row selection checkbox (nested host).
 * - `rui-checkbox[data-table-select-all]` — select-all checkbox in the header (nested host).
 *
 * Do not set `aria-selected` on rows, `aria-sort` on columns, or `checked` on selection checkboxes — the host owns those.
 *
 * Nested hosts: `rui-checkbox` with `data-table-select-row` or `data-table-select-all`.
 *
 * @see https://react-aria.adobe.com/Table
 * @element rui-table
 * @attr {string} label - Accessible name for the table.
 * @attr {('true'|'false')} aria-busy - Whether the collection is currently updating.
 * @attr {('none'|'single'|'multiple')} selection-mode - Row selection mode. Default: `none`.
 * @attr {string} value - Comma-separated selected row ids in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} sort-column - Active sortable column id.
 * @attr {('ascending'|'descending')} sort-direction - Active sorting direction. Default: `ascending`.
 * @fires rui-change - Emitted after the selected row ids change; `detail.value` is `string[]`.
 * @fires rui-sort-change - Emitted after a sortable header changes direction. The table does not reorder rows.
 * @fires rui-row-action - Emitted when an actionable row is activated (Enter / double-click).
 *
 * @remarks
 * Click-to-select is implied by `selection-mode`; it is not a separate attribute.
 * Callers retain ownership of the collection and reorder it after `rui-sort-change`.
 * BEM classes live on the view; the host never queries them.
 */
@customElement('rui-table')
export class RuiTable extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiTableProps;

	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, attribute: 'aria-busy', defaultValue: 'false' }) ariaBusy: 'true' | 'false';
	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'none' }) selectionMode: RuiTableSelectionMode;
	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, attribute: 'sort-column', reflect: true, defaultValue: '' }) sortColumn: string;
	@prop({ type: String, attribute: 'sort-direction', reflect: true, defaultValue: 'ascending' })
	sortDirection: RuiTableSortDirection;

	@event({ name: 'rui-change', bubbles: true, composed: true })
	changeEvent: EventEmitter<RuiTableChangeDetail>;

	@event({ name: 'rui-sort-change', bubbles: true, composed: true })
	sortChangeEvent: EventEmitter<RuiTableSortChangeDetail>;

	@event({ name: 'rui-row-action', bubbles: true, composed: true })
	rowActionEvent: EventEmitter<RuiTableRowActionDetail>;

	private rovingSyncPending = false;
	private readonly roving = createRovingController(this, {
		getItems: () => this.getFocusableCells(),
		getTarget: (): HTMLElement => this,
		orientation: 'none',
	});
	private readonly selection = createSelectionController(this, {
		getItems: () => this.getRows().filter((row) => !row.hidden),
		getValue: () => this.selectedIds(),
		getMode: () => this.selectionMode,
		getValueOf: (row) => row.getAttribute('data-table-row') ?? '',
		isSelectable: (row) => this.isRowSelectable(row),
		getTarget: (): HTMLElement => this,
		onChange: (ids) => this.setSelectedIds(ids),
	});

	constructor() {
		super();
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true },
			onMutate: () => this.queueRovingSync(),
		});
	}

	protected override onConnected(): void {
		this.syncSelectionState();
		this.syncSorting();
		this.syncRovingTabindex();
	}

	@onUpdated(['value', 'selectionMode'])
	onSelectionUpdated(): void {
		this.syncSelectionState();
	}

	@onUpdated(['sortColumn', 'sortDirection'])
	onSortUpdated(): void {
		this.syncSorting();
	}

	private queueRovingSync(): void {
		if (this.rovingSyncPending) {
			return;
		}
		this.rovingSyncPending = true;
		queueMicrotask(() => {
			this.rovingSyncPending = false;
			if (!this.isConnected) {
				return;
			}
			this.syncRovingTabindex();
		});
	}

	private getRows(): HTMLElement[] {
		return Array.from(this.querySelectorAll<HTMLElement>('[data-table-row]'));
	}

	private isRowSelectable(row: HTMLElement): boolean {
		return row.getAttribute('aria-disabled') !== 'true';
	}

	private getSelectableRows(): HTMLElement[] {
		return this.getRows().filter((row) => !row.hidden && this.isRowSelectable(row));
	}

	private getRowCells(row: HTMLElement): HTMLElement[] {
		return Array.from(row.children).filter(
			(child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute('data-table-cell'),
		);
	}

	private getFocusableCells(): HTMLElement[] {
		return this.getSelectableRows().flatMap((row) => this.getRowCells(row));
	}

	private selectedIds(): string[] {
		if (this.selectionMode === 'single') {
			return this.value.length > 0 ? [this.value[0]] : [];
		}
		return this.value;
	}

	private setSelectedIds(ids: string[]): void {
		if (this.selectionMode === 'single') {
			this.value = ids.length > 0 ? [ids[0]] : [];
		} else {
			this.value = ids;
		}
		this.syncSelectionState();
		this.changeEvent.emit({ value: this.value });
	}

	private getActiveCellPosition(): { rowId: string; columnIndex: number } | null {
		const activeCell = this.roving.getActive() ?? this.querySelector<HTMLElement>('[data-table-cell]:focus');
		if (!activeCell) {
			return null;
		}

		const row = activeCell.closest<HTMLElement>('[data-table-row]');
		if (!row) {
			return null;
		}

		const columnIndex = this.getRowCells(row).indexOf(activeCell);
		if (columnIndex < 0) {
			return null;
		}

		return {
			rowId: row.getAttribute('data-table-row') ?? '',
			columnIndex,
		};
	}

	private syncSelectionState(): void {
		const selected = new Set(this.selectedIds());
		const selectableRows = this.getSelectableRows();
		const allState = selectAllState(
			selectableRows.map((row) => row.getAttribute('data-table-row') ?? ''),
			this.selectedIds(),
		);
		const canSelect = this.selectionMode !== 'none';

		for (const row of this.getRows()) {
			const rowId = row.getAttribute('data-table-row') ?? '';
			if (canSelect) {
				row.setAttribute('aria-selected', String(selected.has(rowId)));
			} else {
				row.removeAttribute('aria-selected');
			}
			const rowCheckbox = row.querySelector<RuiCheckbox>('rui-checkbox[data-table-select-row]');
			if (rowCheckbox) {
				rowCheckbox.checked = canSelect && selected.has(rowId);
				rowCheckbox.disabled = !canSelect || row.getAttribute('aria-disabled') === 'true';
			}
		}

		for (const selectAll of this.querySelectorAll<RuiCheckbox>('rui-checkbox[data-table-select-all]')) {
			const canSelectAll = this.selectionMode === 'multiple';
			selectAll.checked = canSelectAll && allState === true;
			selectAll.indeterminate = canSelectAll && allState === 'mixed';
			selectAll.disabled = !canSelectAll || selectableRows.length === 0;
		}
	}

	private syncRovingTabindex(): void {
		const position = this.getActiveCellPosition();
		const row = position
			? this.getRows().find((candidate) => candidate.getAttribute('data-table-row') === position.rowId)
			: undefined;
		this.roving.sync(row && position ? this.getRowCells(row)[position.columnIndex] : undefined);
	}

	private syncSorting(): void {
		for (const column of this.querySelectorAll<HTMLElement>('[data-table-column]')) {
			const id = column.getAttribute('data-table-column');
			if (id && id === this.sortColumn) {
				column.setAttribute('aria-sort', this.sortDirection);
			} else {
				column.removeAttribute('aria-sort');
			}
		}
	}

	/**
	 * @remarks
	 * `rui-checkbox` paints a visible control that is not an `input`. Clicks on
	 * that control still bubble to the cell; treating the nested host as
	 * interactive keeps the cell handler from toggling the row again after
	 * the checkbox's `change`.
	 */
	private isInteractiveTarget(target: HTMLElement): boolean {
		return Boolean(
			target.closest('button, input, select, textarea, a[href], [contenteditable="true"], rui-checkbox'),
		);
	}

	private focusCell(row: HTMLElement, columnIndex: number): void {
		const rowCells = this.getRowCells(row);
		const target = rowCells[Math.min(Math.max(columnIndex, 0), rowCells.length - 1)];
		if (!target || !this.getFocusableCells().includes(target)) {
			return;
		}

		this.roving.focus(target);
		target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	private activateRow(row: HTMLElement): void {
		if (!row.hasAttribute('data-table-actionable') || row.getAttribute('aria-disabled') === 'true') {
			return;
		}
		const rowId = row.getAttribute('data-table-row') ?? '';
		if (rowId) {
			this.rowActionEvent.emit({ rowId });
		}
	}

	@onEvent({ selector: '[data-table-cell]', type: 'click' })
	onCellClick(event: MouseEvent): void {
		const target = event.target as HTMLElement;
		if (this.isInteractiveTarget(target)) {
			return;
		}
		const cell = target.closest<HTMLElement>('[data-table-cell]');
		const row = cell?.closest<HTMLElement>('[data-table-row]');
		if (!cell || !row || !this.contains(row)) {
			return;
		}
		this.selection.click(row, event);
		this.focusCell(row, this.getRowCells(row).indexOf(cell));
	}

	@onEvent({ selector: '[data-table-cell]', type: 'dblclick' })
	onCellDoubleClick(event: Event): void {
		const target = event.target as HTMLElement;
		if (this.isInteractiveTarget(target)) {
			return;
		}
		const row = target.closest<HTMLElement>('[data-table-row]');
		if (row && this.contains(row)) {
			this.activateRow(row);
		}
	}

	@onEvent({ selector: '[data-table-cell]', type: 'keydown' })
	onCellKeydown(event: KeyboardEvent): void {
		const target = event.target as HTMLElement;
		if (this.isInteractiveTarget(target)) {
			return;
		}
		const cell = target.closest<HTMLElement>('[data-table-cell]');
		const row = cell?.closest<HTMLElement>('[data-table-row]');
		if (!cell || !row) {
			return;
		}

		const rows = this.getSelectableRows();
		const rowIndex = rows.indexOf(row);
		const rowCells = this.getRowCells(row);
		const columnIndex = rowCells.indexOf(cell);

		switch (logicalArrowKey(event.key, this)) {
			case 'ArrowRight':
				event.preventDefault();
				this.focusCell(row, columnIndex + 1);
				return;
			case 'ArrowLeft':
				event.preventDefault();
				this.focusCell(row, columnIndex - 1);
				return;
			case 'ArrowDown':
				event.preventDefault();
				this.moveToRow(rows[Math.min(rowIndex + 1, rows.length - 1)] ?? row, columnIndex, event);
				return;
			case 'ArrowUp':
				event.preventDefault();
				this.moveToRow(rows[Math.max(rowIndex - 1, 0)] ?? row, columnIndex, event);
				return;
			case 'Home':
				event.preventDefault();
				this.focusCell(row, 0);
				return;
			case 'End':
				event.preventDefault();
				this.focusCell(row, rowCells.length - 1);
				return;
			case ' ':
				event.preventDefault();
				this.selection.toggle(row);
				return;
			case 'Enter':
				event.preventDefault();
				this.activateRow(row);
				return;
			default:
				return;
		}
	}

	/** Focuses the cell of `columnIndex` in `row`; with Shift held, the selection extends to the row. */
	private moveToRow(row: HTMLElement, columnIndex: number, event: KeyboardEvent): void {
		this.focusCell(row, columnIndex);
		this.selection.move(row, event);
	}

	/** The row checkbox's native `change` bubbles from its input; the host already holds the new `checked`. */
	@onEvent({ selector: 'rui-checkbox[data-table-select-row]', type: 'change' })
	onRowSelectionChange(event: Event): void {
		const checkbox = event.target instanceof Element ? event.target.closest<RuiCheckbox>('rui-checkbox') : null;
		const row = checkbox?.closest<HTMLElement>('[data-table-row]');
		if (!checkbox || !row || !this.contains(row)) {
			return;
		}
		this.selection.toggle(row);
	}

	@onEvent({ selector: 'rui-checkbox[data-table-select-all]', type: 'change' })
	onSelectAllChange(event: Event): void {
		const checkbox = event.target instanceof Element ? event.target.closest<RuiCheckbox>('rui-checkbox') : null;
		if (!checkbox) {
			return;
		}
		if (checkbox.checked) {
			this.selection.selectAll();
		} else {
			this.selection.clear();
		}
	}

	@onEvent({ selector: '[data-table-sort]', type: 'click' })
	onSortClick(event: Event): void {
		const button = (event.target as HTMLElement).closest<HTMLElement>('[data-table-sort]');
		const column = button?.getAttribute('data-table-sort');
		if (!column) {
			return;
		}
		this.sortDirection =
			column === this.sortColumn && this.sortDirection === 'ascending' ? 'descending' : 'ascending';
		this.sortColumn = column;
		this.syncSorting();
		this.sortChangeEvent.emit({ column, direction: this.sortDirection });
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-table': RuiTable;
	}
}
