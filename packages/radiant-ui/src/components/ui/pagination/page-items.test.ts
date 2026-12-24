import { describe, expect, it } from 'vitest';
import { getPageItems } from './page-items';

describe('getPageItems', () => {
	it('lists every page while leaving some out would save nothing', () => {
		expect(getPageItems(4, 7, 1)).toEqual([1, 2, 3, 4, 5, 6, 7]);
	});

	it.each([
		[1, [1, 2, 'end-ellipsis', 20]],
		[10, [1, 'start-ellipsis', 9, 10, 11, 'end-ellipsis', 20]],
		[20, [1, 'start-ellipsis', 19, 20]],
	])('keeps the first, the last and the pages around page %i', (page, items) => {
		expect(getPageItems(page, 20, 1)).toEqual(items);
	});
});
