/** One value or many; `none` selects nothing. */
export type SelectionMode = 'none' | 'single' | 'multiple';

/** The filter every selection helper honours. */
export type SelectionOptions<V> = {
	/** Return `false` for a value the user cannot select or deselect, such as a disabled item. Default: all can. */
	selectable?: (value: V) => boolean;
};

/** Options of `extendSelection`. */
export type ExtendSelectionOptions<V> = SelectionOptions<V> & {
	/** Keep the selected values outside the range. Default `false`: the range replaces them. */
	additive?: boolean;
};

const always = (): boolean => true;

/**
 * The selection after the user toggles `value`.
 *
 * @remarks With `single`, the value replaces the selection, or clears it when it was the selected one. With
 * `multiple`, it is added or removed. With `none`, or for a value `selectable` refuses, nothing changes.
 *
 * @example
 * ```ts
 * toggleSelection(['a'], 'b', 'multiple'); // ['a', 'b']
 * toggleSelection(['a'], 'b', 'single'); // ['b']
 * toggleSelection(['a'], 'a', 'single'); // []
 * ```
 */
export function toggleSelection<V>(
	values: readonly V[],
	value: V,
	mode: SelectionMode,
	{ selectable = always }: SelectionOptions<V> = {},
): V[] {
	if (mode === 'none' || !selectable(value)) {
		return [...values];
	}
	const selected = values.includes(value);
	if (mode === 'single') {
		return selected ? [] : [value];
	}
	return selected ? values.filter((current) => current !== value) : [...values, value];
}

/**
 * The selection after the user extends it from `anchor` to `target`, as Shift+click and Shift+arrow do.
 *
 * @remarks
 * The range is every selectable value of `order` between the two, both included, in the order of `order`. An anchor
 * that is not in `order` starts the range at `target`. Without `additive` the range replaces the selection, except
 * for the selected values `selectable` refuses, which stay; with it the range is added.
 *
 * @example
 * ```ts
 * extendSelection(['a', 'b', 'c', 'd'], 'b', 'd', ['a']); // ['b', 'c', 'd']
 * extendSelection(['a', 'b', 'c', 'd'], 'b', 'd', ['a'], { additive: true }); // ['a', 'b', 'c', 'd']
 * ```
 */
export function extendSelection<V>(
	order: readonly V[],
	anchor: V | null,
	target: V,
	values: readonly V[],
	{ additive = false, selectable = always }: ExtendSelectionOptions<V> = {},
): V[] {
	const end = order.indexOf(target);
	if (end < 0) {
		return [...values];
	}
	const start = anchor === null || !order.includes(anchor) ? end : order.indexOf(anchor);
	const range = order.slice(Math.min(start, end), Math.max(start, end) + 1).filter(selectable);
	const kept = additive ? values : values.filter((value) => !selectable(value));
	const present = new Set(kept);
	return [...kept, ...range.filter((value) => !present.has(value))];
}

/**
 * Whether every selectable value of `order` is selected: `true`, `false` when none is (or none can be), or
 * `'mixed'`, as a select-all checkbox shows it.
 *
 * @example
 * ```ts
 * selectAllState(['a', 'b', 'c'], ['a']); // 'mixed'
 * selectAllState(['a', 'b', 'c'], ['a', 'b'], { selectable: (value) => value !== 'c' }); // true
 * ```
 */
export function selectAllState<V>(
	order: readonly V[],
	values: readonly V[],
	{ selectable = always }: SelectionOptions<V> = {},
): boolean | 'mixed' {
	const candidates = order.filter(selectable);
	const selected = new Set(values);
	const count = candidates.filter((value) => selected.has(value)).length;
	if (count === 0) {
		return false;
	}
	return count === candidates.length ? true : 'mixed';
}
