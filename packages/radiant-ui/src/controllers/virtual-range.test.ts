import { describe, expect, it } from 'vitest';
import { alignVirtualOffset, findVirtualRange, virtualOffsets } from './virtual-range';

const even = (count: number, size: number) => virtualOffsets(Array.from({ length: count }, () => size));

describe('virtualOffsets', () => {
	it('lays items end to end and ends with the total', () => {
		expect(virtualOffsets([10, 20, 30])).toEqual([0, 10, 30, 60]);
		expect(virtualOffsets([])).toEqual([0]);
	});
});

describe('findVirtualRange', () => {
	it('returns the items that overlap the view, plus overscan on each side', () => {
		const offsets = even(100, 20);

		expect(findVirtualRange(offsets, { start: 200, size: 100 })).toEqual({ start: 10, end: 15 });
		expect(findVirtualRange(offsets, { start: 200, size: 100 }, 2)).toEqual({ start: 8, end: 17 });
		expect(findVirtualRange(offsets, { start: 210, size: 100 })).toEqual({ start: 10, end: 16 });
	});

	it('clamps to the items at either end', () => {
		const offsets = even(100, 20);

		expect(findVirtualRange(offsets, { start: 0, size: 100 }, 3)).toEqual({ start: 0, end: 8 });
		expect(findVirtualRange(offsets, { start: 1900, size: 100 }, 3)).toEqual({ start: 92, end: 100 });
		expect(findVirtualRange(virtualOffsets([]), { start: 0, size: 100 }, 3)).toEqual({ start: 0, end: 0 });
	});

	it('reads items of different sizes', () => {
		const offsets = virtualOffsets([50, 10, 10, 10, 50, 50]);

		expect(findVirtualRange(offsets, { start: 55, size: 30 })).toEqual({ start: 1, end: 5 });
	});

	it('keeps one item for an empty viewport', () => {
		expect(findVirtualRange(even(10, 20), { start: 40, size: 0 })).toEqual({ start: 2, end: 3 });
	});
});

describe('alignVirtualOffset', () => {
	const item = { start: 1000, size: 20 };
	const total = 20000;

	it('puts the item at the start, center or end of the view', () => {
		expect(alignVirtualOffset(item, 'start', { start: 0, size: 100 }, total)).toBe(1000);
		expect(alignVirtualOffset(item, 'center', { start: 0, size: 100 }, total)).toBe(960);
		expect(alignVirtualOffset(item, 'end', { start: 0, size: 100 }, total)).toBe(920);
	});

	it('leaves an item in view where it is for auto, and otherwise takes the nearer edge', () => {
		expect(alignVirtualOffset(item, 'auto', { start: 950, size: 100 }, total)).toBe(950);
		expect(alignVirtualOffset(item, 'auto', { start: 1010, size: 100 }, total)).toBe(1000);
		expect(alignVirtualOffset(item, 'auto', { start: 0, size: 100 }, total)).toBe(920);
		expect(alignVirtualOffset({ start: 1000, size: 300 }, 'auto', { start: 0, size: 100 }, total)).toBe(1000);
	});

	it('clamps to the scrollable range', () => {
		expect(alignVirtualOffset({ start: 0, size: 20 }, 'center', { start: 500, size: 100 }, total)).toBe(0);
		expect(alignVirtualOffset({ start: 19980, size: 20 }, 'start', { start: 0, size: 100 }, total)).toBe(19900);
		expect(alignVirtualOffset({ start: 0, size: 20 }, 'start', { start: 0, size: 100 }, 50)).toBe(0);
	});
});
