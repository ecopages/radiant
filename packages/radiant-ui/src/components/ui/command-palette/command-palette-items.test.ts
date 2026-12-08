import { describe, expect, it } from 'vitest';
import { flattenGroups, groupItems, type CommandPaletteItem } from './command-palette-items';
import { addRecent, type RecentItem } from './command-palette-recents';

const item = (id: string, group?: string): CommandPaletteItem => ({ id, label: id, group });

describe('groupItems', () => {
	it('puts ungrouped items first and groups in order of first appearance', () => {
		const groups = groupItems([item('a', 'Docs'), item('b'), item('c', 'API'), item('d', 'Docs'), item('e')]);

		expect(groups.map((group) => group.label)).toEqual([null, 'Docs', 'API']);
		expect(groups.map((group) => group.items.map((entry) => entry.id))).toEqual([['b', 'e'], ['a', 'd'], ['c']]);
		expect(flattenGroups(groups).map((entry) => entry.id)).toEqual(['b', 'e', 'a', 'd', 'c']);
	});

	it('treats an empty group name as no group and returns nothing for nothing', () => {
		expect(groupItems([item('a', '')]).map((group) => group.label)).toEqual([null]);
		expect(groupItems([])).toEqual([]);
	});
});

describe('addRecent', () => {
	const recent = (id: string): RecentItem => ({ id, label: id });

	it('puts the item first, replaces an earlier entry with the same id and caps the list', () => {
		const list = [recent('a'), recent('b'), recent('c')];

		expect(addRecent(list, item('b'), 3).map((entry) => entry.id)).toEqual(['b', 'a', 'c']);
		expect(addRecent(list, item('d'), 3).map((entry) => entry.id)).toEqual(['d', 'a', 'b']);
		expect(addRecent(list, item('d'), 0)).toEqual([]);
	});

	it('keeps only the stored fields of an item', () => {
		const [stored] = addRecent([], { id: 'a', label: 'A', href: '/a', data: { secret: true } }, 5);

		expect(Object.keys(stored).sort()).toEqual(['description', 'group', 'href', 'id', 'label']);
		expect('data' in stored).toBe(false);
	});
});
