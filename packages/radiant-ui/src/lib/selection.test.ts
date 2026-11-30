import { describe, expect, it } from 'vitest';
import { extendSelection, selectAllState, toggleSelection } from './selection';

const ORDER = ['a', 'b', 'c', 'd', 'e'];
const notC = (value: string) => value !== 'c';

describe('toggleSelection', () => {
	it('adds or removes a value in multiple mode', () => {
		expect(toggleSelection(['a'], 'b', 'multiple')).toEqual(['a', 'b']);
		expect(toggleSelection(['a', 'b'], 'a', 'multiple')).toEqual(['b']);
	});

	it('replaces or clears the value in single mode', () => {
		expect(toggleSelection(['a'], 'b', 'single')).toEqual(['b']);
		expect(toggleSelection(['a'], 'a', 'single')).toEqual([]);
	});

	it('changes nothing in none mode or for a value the filter refuses', () => {
		expect(toggleSelection(['a'], 'b', 'none')).toEqual(['a']);
		expect(toggleSelection(['a'], 'c', 'multiple', { selectable: notC })).toEqual(['a']);
		expect(toggleSelection(['c'], 'c', 'multiple', { selectable: notC })).toEqual(['c']);
	});
});

describe('extendSelection', () => {
	it('replaces the selection with the range from the anchor, in either direction', () => {
		expect(extendSelection(ORDER, 'b', 'd', ['e'])).toEqual(['b', 'c', 'd']);
		expect(extendSelection(ORDER, 'd', 'b', ['e'])).toEqual(['b', 'c', 'd']);
	});

	it('adds the range to the selection when additive', () => {
		expect(extendSelection(ORDER, 'c', 'd', ['a', 'd'], { additive: true })).toEqual(['a', 'd', 'c']);
	});

	it('skips values the filter refuses and keeps the selected ones it refuses', () => {
		expect(extendSelection(ORDER, 'a', 'e', [], { selectable: notC })).toEqual(['a', 'b', 'd', 'e']);
		expect(extendSelection(['a', 'b', 'c'], 'a', 'b', ['c'], { selectable: notC })).toEqual(['c', 'a', 'b']);
	});

	it('starts the range at the target without an anchor, and ignores a target outside the order', () => {
		expect(extendSelection(ORDER, null, 'c', ['a'])).toEqual(['c']);
		expect(extendSelection(ORDER, 'gone', 'c', ['a'], { additive: true })).toEqual(['a', 'c']);
		expect(extendSelection(ORDER, 'a', 'gone', ['b'])).toEqual(['b']);
	});
});

describe('selectAllState', () => {
	it('is true, false or mixed from the selectable values', () => {
		expect(selectAllState(ORDER, [])).toBe(false);
		expect(selectAllState(ORDER, ['a'])).toBe('mixed');
		expect(selectAllState(ORDER, ORDER)).toBe(true);
	});

	it('leaves disabled values out of the count', () => {
		expect(selectAllState(ORDER, ['a', 'b', 'd', 'e'], { selectable: notC })).toBe(true);
		expect(selectAllState(ORDER, ['c'], { selectable: notC })).toBe(false);
		expect(selectAllState(['c'], [], { selectable: notC })).toBe(false);
	});
});
