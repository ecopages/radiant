import { isKeyedJsxValue, isSubscribableJsxValue } from './types/renderable-guards.ts';
import { KEYED_VALUE_SYMBOL, SUBSCRIBABLE_JSX_VALUE_SYMBOL } from './types/index.ts';
import { REUSABLE_SOURCE, type ReusableSourceMark } from './dom-render/reusable-source.ts';
import type { JsxKey, JsxRenderable, KeyedJsxValue, SignalLike, SubscribableJsxValue } from './types/index.ts';

/** A list signal or subscribable, for {@link MapItems}. */
export type MapItemsSource<Item> = SignalLike<readonly Item[]> | SubscribableJsxValue<readonly Item[]>;

export type MapItemsProps<Item> = {
	/** The list. A signal, so the rows it renders can be kept across renders of the view around it. */
	each: MapItemsSource<Item>;
	/** Renders one item; called once per item, the first time it appears. */
	children: (item: Item) => JsxRenderable;
};

type MapItemsState<Item> = {
	project: (item: Item) => JsxRenderable;
	rows: Map<Item, JsxRenderable>;
};

/**
 * Renders each item of a list signal once, and reuses that row while the item stays in the list: the JSX form of
 * `mapItems` from `@ecopages/signals`.
 *
 * @remarks Rows are kept by item identity. When the list changes, only new items are rendered; the others return the
 * very same row, which the renderer skips, so a swap or a removal touches only the rows that moved or left. A row
 * without a `key` is keyed by its item, so it keeps its nodes when it moves.
 *
 * The rows belong to the place the element is mounted, like a component instance's state in other renderers. A view
 * that renders again (a Radiant host's `render()`, or a second `root.render(...)`) keeps the rows and subscription
 * mounted there, as long as `each` is the same source, and two places that read one list each keep their own. A new
 * `children` function applies to items that appear after it. Items are rendered when the list notifies, outside the
 * computation that created the view, so reading an item's signals in `children` does not subscribe the view to them;
 * bind the signals in the row instead to keep them live.
 *
 * @example
 * ```tsx
 * <tbody>
 *   <MapItems each={rows}>{(row) => <tr>{row.label}</tr>}</MapItems>
 * </tbody>
 * ```
 */
export function MapItems<Item>(props: MapItemsProps<Item>): JsxRenderable {
	return createRowsBinding(props.each, { project: props.children, rows: new Map() });
}

/**
 * The rows as a subscribable child the renderer mounts and follows.
 *
 * @remarks Marked with {@link REUSABLE_SOURCE}, so the binding a later render creates for the same `each` hands its
 * `children` to the one already mounted, which keeps its rows.
 */
function createRowsBinding<Item>(source: MapItemsSource<Item>, state: MapItemsState<Item>): JsxRenderable {
	const read: () => readonly Item[] = isSubscribableJsxValue(source)
		? () => (source as SubscribableJsxValue<readonly Item[]>).getValue()
		: () => (source as SignalLike<readonly Item[]>).get();
	const mark: ReusableSourceMark & { state: MapItemsState<Item> } = {
		key: source,
		state,
		adopt(next) {
			state.project = (next as typeof mark).state.project;
		},
	};

	return {
		[REUSABLE_SOURCE]: mark,
		[SUBSCRIBABLE_JSX_VALUE_SYMBOL]: true,
		getValue: () => renderRows(state, read()),
		subscribe: (notify: (value: JsxRenderable) => void) =>
			source.subscribe((items) => notify(renderRows(state, items))),
	} as unknown as SubscribableJsxValue<JsxRenderable>;
}

function renderRows<Item>(state: MapItemsState<Item>, items: readonly Item[]): JsxRenderable {
	const rows = new Map<Item, JsxRenderable>();
	const rendered = Array.from(items, (item) => {
		let row = rows.get(item);

		if (row === undefined) {
			row = state.rows.get(item) ?? keyRow(item, state.project(item));
			rows.set(item, row);
		}

		return row;
	});

	state.rows = rows;
	return rendered;
}

/**
 * @remarks A row the author keyed keeps its key. Any other row is keyed by its item itself: the renderer keeps keyed
 * records in a `Map`, so an object key costs no string, and it cannot equal an author's string or number key.
 */
function keyRow<Item>(item: Item, row: JsxRenderable): JsxRenderable {
	if (isKeyedJsxValue(row)) return row;
	return { key: item as unknown as JsxKey, value: row, [KEYED_VALUE_SYMBOL]: true } satisfies KeyedJsxValue;
}
