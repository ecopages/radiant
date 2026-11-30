import { describe, expect, it } from 'vitest';
import { createTreeCollection, toggleTreeChecked, treeCheckedStates, treeFromNested } from './tree-collection';

/**
 * ```
 * fruit
 *   apple
 *   pear
 * veg
 *   roots
 *     carrot
 *     beet
 *   leek
 * empty (branch: true)
 * ```
 */
const NODES = [
	{ key: 'fruit' },
	{ key: 'apple', parent: 'fruit' },
	{ key: 'pear', parent: 'fruit' },
	{ key: 'veg' },
	{ key: 'roots', parent: 'veg' },
	{ key: 'carrot', parent: 'roots' },
	{ key: 'beet', parent: 'roots' },
	{ key: 'leek', parent: 'veg' },
	{ key: 'empty', branch: true },
];

const tree = createTreeCollection(NODES);

describe('createTreeCollection', () => {
	it('gives each node its parent, 1-based level and 1-based position among its siblings', () => {
		expect(tree.parent('carrot')).toBe('roots');
		expect(tree.parent('veg')).toBeNull();
		expect(tree.level('veg')).toBe(1);
		expect(tree.level('beet')).toBe(3);
		expect(tree.position('pear')).toEqual({ index: 2, size: 2 });
		expect(tree.position('veg')).toEqual({ index: 2, size: 3 });
		expect(tree.position('leek')).toEqual({ index: 2, size: 2 });
	});

	it('lists children, descendants in tree order and ancestors from the outermost', () => {
		expect(tree.children(null)).toEqual(['fruit', 'veg', 'empty']);
		expect(tree.children('veg')).toEqual(['roots', 'leek']);
		expect(tree.descendants('veg')).toEqual(['roots', 'carrot', 'beet', 'leek']);
		expect(tree.ancestors('beet')).toEqual(['veg', 'roots']);
		expect(tree.ancestors('veg')).toEqual([]);
	});

	it('marks nodes with children and nodes flagged branch as branches', () => {
		expect(tree.isBranch('roots')).toBe(true);
		expect(tree.isBranch('empty')).toBe(true);
		expect(tree.isBranch('leek')).toBe(false);
	});

	it('shows only the nodes whose ancestors are all expanded', () => {
		expect(tree.visible([])).toEqual(['fruit', 'veg', 'empty']);
		expect(tree.visible(['veg'])).toEqual(['fruit', 'veg', 'roots', 'leek', 'empty']);
		expect(tree.visible(['roots'])).toEqual(['fruit', 'veg', 'empty']);
		expect(tree.visible(['veg', 'roots'])).toEqual(['fruit', 'veg', 'roots', 'carrot', 'beet', 'leek', 'empty']);
	});

	it('puts a parent before its children whatever order the nodes come in, and treats a missing parent as top-level', () => {
		const shuffled = createTreeCollection([
			{ key: 'child', parent: 'root' },
			{ key: 'root' },
			{ key: 'orphan', parent: 'gone' },
		]);
		expect(shuffled.keys()).toEqual(['root', 'child', 'orphan']);
		expect(shuffled.level('orphan')).toBe(1);
		expect(shuffled.size).toBe(3);
	});

	it('makes a node of a parent cycle top-level instead of hiding the cycle', () => {
		const cyclic = createTreeCollection([{ key: 'a', parent: 'b' }, { key: 'b', parent: 'a' }, { key: 'c' }]);
		expect(cyclic.keys()).toEqual(['c', 'a', 'b']);
		expect(cyclic.ancestors('b')).toEqual(['a']);
		expect(cyclic.position('a')).toEqual({ index: 2, size: 2 });
	});

	it('keeps a descendant listed before the cycle it hangs from under its parent', () => {
		const cyclic = createTreeCollection([
			{ key: 'leaf', parent: 'a' },
			{ key: 'a', parent: 'b' },
			{ key: 'b', parent: 'a' },
		]);
		expect(cyclic.parent('leaf')).toBe('a');
		expect(cyclic.children(null)).toEqual(['a']);
	});

	it('repairs a self-cycle on a NaN key', () => {
		const cyclic = createTreeCollection([
			{ key: Number.NaN, parent: Number.NaN },
			{ key: 1, parent: Number.NaN },
		]);
		expect(cyclic.keys()).toEqual([Number.NaN, 1]);
		expect(cyclic.parent(1)).toBeNaN();
	});

	it('takes any key a Map takes', () => {
		const a = { name: 'a' };
		const b = { name: 'b' };
		const objects = createTreeCollection([{ key: a }, { key: b, parent: a }]);
		expect(objects.level(b)).toBe(2);
	});

	it('throws for a key it does not hold', () => {
		expect(() => tree.level('missing')).toThrow(/missing/);
		expect(tree.has('missing')).toBe(false);
	});
});

describe('treeFromNested', () => {
	it('keys nested items by id and keeps each item on its node', () => {
		type Item = { id: string; children?: Item[] };
		const items: Item[] = [{ id: 'src', children: [{ id: 'app' }, { id: 'lib', children: [] }] }];
		const nested = treeFromNested(items);
		expect(nested.keys()).toEqual(['src', 'app', 'lib']);
		expect(nested.parent('lib')).toBe('src');
		expect(nested.node('src').item).toBe(items[0]);
		expect(nested.isBranch('lib')).toBe(false);
	});
});

describe('treeCheckedStates', () => {
	it('derives mixed and checked branches from the leaves in a cascading strategy', () => {
		const states = treeCheckedStates(tree, ['carrot'], 'leaf');
		expect(states.get('roots')).toBe('mixed');
		expect(states.get('veg')).toBe('mixed');
		expect(states.get('fruit')).toBe(false);
		expect(treeCheckedStates(tree, ['carrot', 'beet'], 'leaf').get('roots')).toBe(true);
	});

	it('reads a branch in the value as all its leaves', () => {
		for (const strategy of ['leaf', 'trunk', 'branch'] as const) {
			const states = treeCheckedStates(tree, ['roots'], strategy);
			expect(states.get('carrot')).toBe(true);
			expect(states.get('roots')).toBe(true);
			expect(states.get('veg')).toBe('mixed');
		}
	});

	it('checks each node on its own with independent', () => {
		const states = treeCheckedStates(tree, ['roots'], 'independent');
		expect(states.get('roots')).toBe(true);
		expect(states.get('carrot')).toBe(false);
		expect(states.get('veg')).toBe(false);
	});

	it('treats an empty branch as its own leaf', () => {
		expect(treeCheckedStates(tree, ['empty'], 'leaf').get('empty')).toBe(true);
	});
});

describe('toggleTreeChecked', () => {
	it('stores the checked leaves with leaf', () => {
		expect(toggleTreeChecked(tree, ['apple'], 'fruit', { strategy: 'leaf' })).toEqual(['apple', 'pear']);
		expect(toggleTreeChecked(tree, ['apple', 'pear'], 'fruit', { strategy: 'leaf' })).toEqual([]);
		expect(toggleTreeChecked(tree, [], 'veg', { strategy: 'leaf' })).toEqual(['carrot', 'beet', 'leek']);
	});

	it('stores the outermost fully checked nodes with trunk', () => {
		expect(toggleTreeChecked(tree, ['apple'], 'pear', { strategy: 'trunk' })).toEqual(['fruit']);
		expect(toggleTreeChecked(tree, ['leek'], 'roots', { strategy: 'trunk' })).toEqual(['veg']);
		expect(toggleTreeChecked(tree, ['veg'], 'carrot', { strategy: 'trunk' })).toEqual(['beet', 'leek']);
	});

	it('stores every fully checked node with branch', () => {
		expect(toggleTreeChecked(tree, ['carrot'], 'beet', { strategy: 'branch' })).toEqual([
			'roots',
			'carrot',
			'beet',
		]);
		expect(toggleTreeChecked(tree, [], 'veg', { strategy: 'branch' })).toEqual([
			'veg',
			'roots',
			'carrot',
			'beet',
			'leek',
		]);
	});

	it('flips only the node with independent', () => {
		expect(toggleTreeChecked(tree, ['carrot'], 'roots', { strategy: 'independent' })).toEqual(['roots', 'carrot']);
		expect(toggleTreeChecked(tree, ['roots'], 'roots', { strategy: 'independent' })).toEqual([]);
	});

	it('leaves a locked leaf as it is, so its branch stays mixed and a second press unchecks the rest', () => {
		const checkable = (key: string) => key !== 'beet';
		const once = toggleTreeChecked(tree, [], 'roots', { strategy: 'leaf', checkable });
		expect(once).toEqual(['carrot']);
		expect(treeCheckedStates(tree, once, 'leaf').get('roots')).toBe('mixed');
		expect(toggleTreeChecked(tree, once, 'roots', { strategy: 'leaf', checkable })).toEqual([]);
	});

	it('returns a refused toggle unchanged, so a checked branch still stands for children that load later', () => {
		const lazy = createTreeCollection([{ key: 'p' }, { key: 'a', parent: 'p' }]);
		const checkable = (key: string) => key !== 'a';
		expect(toggleTreeChecked(lazy, ['p'], 'a', { strategy: 'leaf', checkable })).toEqual(['p']);
		expect(toggleTreeChecked(lazy, ['p'], 'p', { strategy: 'trunk', checkable })).toEqual(['p']);
	});

	it('protects everything under a locked branch, and refuses toggling a locked node', () => {
		const checkable = (key: string) => key !== 'roots';
		expect(toggleTreeChecked(tree, [], 'veg', { strategy: 'leaf', checkable })).toEqual(['leek']);
		expect(toggleTreeChecked(tree, [], 'carrot', { strategy: 'leaf', checkable })).toEqual([]);
		expect(toggleTreeChecked(tree, ['roots'], 'roots', { strategy: 'independent', checkable })).toEqual(['roots']);
		expect(toggleTreeChecked(tree, ['roots', 'roots'], 'roots', { strategy: 'independent', checkable })).toEqual([
			'roots',
			'roots',
		]);
	});
});
