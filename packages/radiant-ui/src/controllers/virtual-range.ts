/** One item of a virtualized list: its index, where it starts along the scroll axis and its size, in px. */
export type VirtualItem = { index: number; start: number; size: number };

/**
 * Where `scrollToIndex` puts an item: at the start, center or end of the viewport, or for `auto` nowhere when it is
 * already fully in view, else at the nearer edge.
 */
export type VirtualAlign = 'start' | 'center' | 'end' | 'auto';

/** The visible stretch of a scroller along its axis: the scroll offset and the viewport size, in px. */
export type VirtualView = { start: number; size: number };

/**
 * The start offset of each item laid end to end, plus the total.
 *
 * @returns `count + 1` offsets: item `i` starts at `offsets[i]`, and `offsets[count]` is the size of all items.
 *
 * @example
 * ```ts
 * virtualOffsets([10, 20, 30]); // [0, 10, 30, 60]
 * ```
 */
export function virtualOffsets(sizes: readonly number[]): number[] {
	const offsets = [0];
	for (const size of sizes) {
		offsets.push(offsets.at(-1)! + size);
	}
	return offsets;
}

/**
 * The items to render for a view: those that overlap it, plus `overscan` more on each side.
 *
 * @remarks Binary search over `offsets` from `virtualOffsets`, so it costs `O(log count)`.
 *
 * @returns The first index and one past the last, clamped to the items.
 *
 * @example
 * ```ts
 * // 100 items of 20px, a 100px viewport scrolled to 200px
 * findVirtualRange(virtualOffsets(Array(100).fill(20)), { start: 200, size: 100 }, 2); // { start: 8, end: 17 }
 * ```
 */
export function findVirtualRange(
	offsets: readonly number[],
	view: VirtualView,
	overscan = 0,
): { start: number; end: number } {
	const count = offsets.length - 1;
	const first = searchOffsets(offsets, (offset) => offset > view.start) - 1;
	const last = Math.max(
		first + 1,
		searchOffsets(offsets, (offset) => offset >= view.start + view.size),
	);
	return { start: Math.max(0, first - overscan), end: Math.min(count, last + overscan) };
}

/**
 * The scroll offset that puts an item where `align` says, clamped to the scrollable range.
 *
 * @example
 * ```ts
 * // a 20px item at 1000px in a 100px viewport, 20000px in all
 * alignVirtualOffset({ start: 1000, size: 20 }, 'center', { start: 0, size: 100 }, 20000); // 960
 * alignVirtualOffset({ start: 1000, size: 20 }, 'auto', { start: 950, size: 100 }, 20000); // 950, already in view
 * ```
 */
export function alignVirtualOffset(
	item: Pick<VirtualItem, 'start' | 'size'>,
	align: VirtualAlign,
	view: VirtualView,
	total: number,
): number {
	const end = item.start + item.size - view.size;
	let offset: number;
	if (align === 'start') {
		offset = item.start;
	} else if (align === 'end') {
		offset = end;
	} else if (align === 'center') {
		offset = item.start + item.size / 2 - view.size / 2;
	} else if (item.start >= view.start && item.start + item.size <= view.start + view.size) {
		offset = view.start;
	} else {
		offset = item.start < view.start || item.size > view.size ? item.start : end;
	}
	return Math.min(Math.max(0, offset), Math.max(0, total - view.size));
}

/** The first index among the `count + 1` offsets for which `past` holds; `past` is false, then true, along them. */
function searchOffsets(offsets: readonly number[], past: (offset: number) => boolean): number {
	let low = 0;
	let high = offsets.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if (past(offsets[middle]!)) {
			high = middle;
		} else {
			low = middle + 1;
		}
	}
	return low;
}
