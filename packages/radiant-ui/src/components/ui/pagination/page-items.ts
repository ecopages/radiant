/** A page number, or a run of pages left out. */
export type RuiPageItem = number | 'start-ellipsis' | 'end-ellipsis';

/**
 * The pages a numbered pagination shows: the first, the last, the current one and `siblingCount` on each side of it,
 * with the runs between left out. Every page is listed when leaving some out would save nothing.
 *
 * @param page - The current page, from 1 to `pageCount`.
 * @param pageCount - How many pages there are, at least 1.
 * @param siblingCount - Pages shown on each side of the current one.
 */
export function getPageItems(page: number, pageCount: number, siblingCount: number): RuiPageItem[] {
	const visibleCount = siblingCount * 2 + 5;
	if (pageCount <= visibleCount) {
		return Array.from({ length: pageCount }, (_, index) => index + 1);
	}

	const start = Math.max(2, page - siblingCount);
	const end = Math.min(pageCount - 1, page + siblingCount);
	const items: RuiPageItem[] = [1];
	if (start > 2) items.push('start-ellipsis');
	for (let current = start; current <= end; current += 1) items.push(current);
	if (end < pageCount - 1) items.push('end-ellipsis');
	items.push(pageCount);
	return items;
}
