/** One node of a tree collection: its key, the key of its parent, and whether it is a branch without children yet. */
export type TreeNode<K = string> = {
	/** Unique in the collection, and never `null`, which `children(null)` uses for the top level. */
	key: K;
	/** The parent's key. `null`, `undefined` or a key that is not in the collection makes the node top-level. */
	parent?: K | null;
	/** Marks an empty or lazily loaded folder as a branch. A node with children is a branch without it. */
	branch?: boolean;
};

/** A node's place among its siblings, both 1-based, as `aria-posinset` and `aria-setsize` take them. */
export type TreePosition = { index: number; size: number };

/** The hierarchy of a flat node list: parents, levels, positions, and the rows an expanded set shows. */
export type TreeCollection<K = string, N extends TreeNode<K> = TreeNode<K>> = {
	/** The node count. */
	readonly size: number;
	/** Every key in tree order: each parent before its children, siblings in the order the nodes listed them. */
	keys(): K[];
	has(key: K): boolean;
	/** The node `key` was created from. */
	node(key: K): N;
	/** The parent's key, or `null` for a top-level node. */
	parent(key: K): K | null;
	/** Depth, 1 for a top-level node, as `aria-level` takes it. */
	level(key: K): number;
	position(key: K): TreePosition;
	/** Whether the node has children or was marked `branch`. */
	isBranch(key: K): boolean;
	/** Immediate children in order; `children(null)` returns the top-level nodes. */
	children(key: K | null): K[];
	/** Every node below `key`, in tree order. */
	descendants(key: K): K[];
	/** The path to `key`, from the outermost ancestor inward, without `key`. */
	ancestors(key: K): K[];
	/** The keys whose ancestors are all in `expanded`, in tree order: the rows a tree view shows. */
	visible(expanded: Iterable<K>): K[];
};

type TreeEntry<K, N> = { node: N; parent: K | null; children: K[]; level: number; index: number };

/**
 * Builds a tree collection from a flat node list.
 *
 * @remarks
 * Pure, and keys can be any value a `Map` takes, such as strings or elements. Children keep the order the nodes are
 * listed in, and `keys()` walks the tree depth first, so a parent listed after its child still comes first. Keys
 * must be unique; a later duplicate replaces the earlier node.
 *
 * @example
 * ```ts
 * const tree = createTreeCollection([{ key: 'src' }, { key: 'app.ts', parent: 'src' }, { key: 'lib.ts', parent: 'src' }]);
 * tree.level('lib.ts'); // 2
 * tree.position('lib.ts'); // { index: 2, size: 2 }
 * tree.visible([]); // ['src']
 * ```
 */
export function createTreeCollection<N extends TreeNode<unknown>>(nodes: readonly N[]): TreeCollection<N['key'], N> {
	type K = N['key'];
	const entries = new Map<K, TreeEntry<K, N>>();
	for (const node of nodes) {
		entries.set(node.key, { node, parent: null, children: [], level: 1, index: 1 });
	}

	const roots: K[] = [];
	for (const [key, entry] of entries) {
		const parentKey = entry.node.parent as K | null | undefined;
		const parent = parentKey == null ? undefined : entries.get(parentKey);
		if (parent) {
			entry.parent = parentKey as K;
			parent.children.push(key);
		} else {
			roots.push(key);
		}
	}

	const order: K[] = [];
	const walk = (siblings: K[], level: number): void => {
		siblings.forEach((key, index) => {
			const entry = entries.get(key)!;
			entry.level = level;
			entry.index = index + 1;
			order.push(key);
			walk(entry.children, level + 1);
		});
	};
	walk(roots, 1);
	if (order.length < entries.size) {
		breakCycles(entries, roots, new Set(order));
		order.length = 0;
		walk(roots, 1);
	}

	const entryOf = (key: K): TreeEntry<K, N> => {
		const entry = entries.get(key);
		if (!entry) {
			throw new Error(`Tree collection has no node with key ${String(key)}`);
		}
		return entry;
	};
	const siblingsOf = (key: K): K[] => {
		const parent = entryOf(key).parent;
		return parent === null ? roots : entryOf(parent).children;
	};

	return {
		size: order.length,
		keys: () => [...order],
		has: (key) => entries.has(key),
		node: (key) => entryOf(key).node,
		parent: (key) => entryOf(key).parent,
		level: (key) => entryOf(key).level,
		position: (key) => ({ index: entryOf(key).index, size: siblingsOf(key).length }),
		isBranch: (key) => {
			const entry = entryOf(key);
			return entry.children.length > 0 || entry.node.branch === true;
		},
		children: (key) => [...(key === null ? roots : entryOf(key).children)],
		descendants(key) {
			const result: K[] = [];
			const collect = (children: K[]): void => {
				for (const child of children) {
					result.push(child);
					collect(entryOf(child).children);
				}
			};
			collect(entryOf(key).children);
			return result;
		},
		ancestors(key) {
			const path: K[] = [];
			for (let parent = entryOf(key).parent; parent !== null; parent = entryOf(parent).parent) {
				path.unshift(parent);
			}
			return path;
		},
		visible(expanded) {
			const open = new Set(expanded);
			const result: K[] = [];
			const collect = (children: K[]): void => {
				for (const child of children) {
					result.push(child);
					if (open.has(child)) {
						collect(entryOf(child).children);
					}
				}
			};
			collect(roots);
			return result;
		},
	};
}

/**
 * Makes one node of each parent cycle top-level, so a cycle cannot hide nodes or loop.
 *
 * @remarks An unreached node's parent chain never reaches the top level, so it ends in a cycle. The first node met
 * twice on that chain is detached, and the rest of the cycle, with every node that hangs from it, stays under it.
 */
function breakCycles<K, N>(entries: Map<K, TreeEntry<K, N>>, roots: K[], reached: Set<K>): void {
	const reach = (key: K): void => {
		reached.add(key);
		entries.get(key)!.children.forEach(reach);
	};
	for (const key of entries.keys()) {
		if (reached.has(key)) {
			continue;
		}
		const chain = new Set<K>();
		let node = key;
		while (!chain.has(node)) {
			chain.add(node);
			node = entries.get(node)!.parent as K;
		}
		const entry = entries.get(node)!;
		const parent = entries.get(entry.parent as K)!;
		parent.children = parent.children.filter((child) => entries.get(child) !== entry);
		entry.parent = null;
		roots.push(node);
		reach(node);
	}
}

/** Nested data such as the `nodes` of `RuiTree` or the `rows` of `RuiTreegrid`. */
export type NestedTreeItem<T> = { id: string; children?: readonly T[] };

/** A node `treeFromNested` creates: the item, its id as key, and its parent's id. */
export type NestedTreeNode<T> = { key: string; parent: string | null; branch: boolean; item: T };

/**
 * A tree collection over nested items, keyed by `id`, with each item at `node(key).item`.
 *
 * @remarks An item with a non-empty `children` array is a branch, as the views render it.
 *
 * @example
 * ```ts
 * const tree = treeFromNested([{ id: 'src', children: [{ id: 'app.ts' }] }]);
 * tree.parent('app.ts'); // 'src'
 * ```
 */
export function treeFromNested<T extends NestedTreeItem<T>>(
	items: readonly T[],
): TreeCollection<string, NestedTreeNode<T>> {
	const nodes: NestedTreeNode<T>[] = [];
	const collect = (children: readonly T[], parent: string | null): void => {
		for (const item of children) {
			nodes.push({ key: item.id, parent, branch: Boolean(item.children?.length), item });
			if (item.children) {
				collect(item.children, item.id);
			}
		}
	};
	collect(items, null);
	return createTreeCollection(nodes);
}

/**
 * What a checked value holds, and so how checking cascades.
 *
 * - `leaf`: the checked leaves. Checking a branch checks its leaves.
 * - `trunk`: the outermost fully checked nodes, so a checked folder stands for its contents.
 * - `branch`: every fully checked node, branches and leaves.
 * - `independent`: each checked node on its own, with no cascade and no mixed state.
 *
 * @remarks In the three cascading strategies a branch in the value stands for all its leaves, so a value stays
 * meaningful when the strategy changes or children load later.
 */
export type TreeCheckedStrategy = 'leaf' | 'trunk' | 'branch' | 'independent';

/** A node's checked state: `'mixed'` for a branch with some of its leaves checked, as `aria-checked` takes it. */
export type TreeCheckedState = boolean | 'mixed';

/** Options of `toggleTreeChecked`. */
export type ToggleTreeCheckedOptions<K> = {
	strategy: TreeCheckedStrategy;
	/**
	 * Return `false` to lock a node: it keeps its state, and in a cascading strategy so does everything below it.
	 * Default: every node is checkable.
	 */
	checkable?: (key: K) => boolean;
};

/** The leaves under `key`, or `key` itself when it has no children (an empty branch counts as its own leaf). */
function leavesOf<K>(tree: TreeCollection<K>, key: K): K[] {
	return [key, ...tree.descendants(key)].filter((node) => tree.children(node).length === 0);
}

function checkedLeaves<K>(tree: TreeCollection<K>, checked: Iterable<K>): Set<K> {
	const leaves = new Set<K>();
	for (const key of checked) {
		if (tree.has(key)) {
			for (const leaf of leavesOf(tree, key)) {
				leaves.add(leaf);
			}
		}
	}
	return leaves;
}

function cascadedStates<K>(tree: TreeCollection<K>, leaves: ReadonlySet<K>): Map<K, TreeCheckedState> {
	const states = new Map<K, TreeCheckedState>();
	const resolve = (key: K): TreeCheckedState => {
		const children = tree.children(key);
		if (children.length === 0) {
			states.set(key, leaves.has(key));
			return leaves.has(key);
		}
		const childStates = children.map(resolve);
		const state: TreeCheckedState = childStates.every((child) => child === true)
			? true
			: childStates.every((child) => child === false)
				? false
				: 'mixed';
		states.set(key, state);
		return state;
	};
	tree.children(null).forEach(resolve);
	return states;
}

function serializeChecked<K>(
	tree: TreeCollection<K>,
	leaves: ReadonlySet<K>,
	strategy: Exclude<TreeCheckedStrategy, 'independent'>,
): K[] {
	if (strategy === 'leaf') {
		return tree.keys().filter((key) => tree.children(key).length === 0 && leaves.has(key));
	}
	const states = cascadedStates(tree, leaves);
	const fullyChecked = tree.keys().filter((key) => states.get(key) === true);
	if (strategy === 'branch') {
		return fullyChecked;
	}
	return fullyChecked.filter((key) => {
		const parent = tree.parent(key);
		return parent === null || states.get(parent) !== true;
	});
}

/**
 * The checked state of every node for a checked value.
 *
 * @remarks Keys in `checked` that are not in the tree are ignored. Pass the strategy the value was made with.
 *
 * @example
 * ```ts
 * const tree = createTreeCollection([{ key: 'fruit' }, { key: 'apple', parent: 'fruit' }, { key: 'pear', parent: 'fruit' }]);
 * treeCheckedStates(tree, ['apple'], 'leaf').get('fruit'); // 'mixed'
 * ```
 */
export function treeCheckedStates<K>(
	tree: TreeCollection<K>,
	checked: Iterable<K>,
	strategy: TreeCheckedStrategy,
): Map<K, TreeCheckedState> {
	if (strategy === 'independent') {
		const set = new Set(checked);
		return new Map(tree.keys().map((key) => [key, set.has(key)]));
	}
	return cascadedStates(tree, checkedLeaves(tree, checked));
}

/**
 * The checked value after the user toggles `key`.
 *
 * @remarks
 * In a cascading strategy, toggling a node unchecks its editable leaves when they are all checked, and checks them
 * otherwise. A leaf is editable when neither it nor any ancestor is locked by `checkable`, so a branch can stay mixed
 * because of a locked leaf, and pressing it again unchecks the rest. Toggling a locked node, or one under a locked
 * branch, or one with no editable leaf, returns `checked` unchanged, so a branch it holds keeps standing for
 * children that load later. With `independent`, only `key` changes, unless it is locked itself. A changed
 * result is in tree order, in the form `strategy` stores.
 *
 * @example
 * ```ts
 * toggleTreeChecked(tree, ['apple'], 'fruit', { strategy: 'leaf' }); // ['apple', 'pear']
 * toggleTreeChecked(tree, ['apple'], 'fruit', { strategy: 'trunk' }); // ['fruit']
 * ```
 */
export function toggleTreeChecked<K>(
	tree: TreeCollection<K>,
	checked: Iterable<K>,
	key: K,
	{ strategy, checkable = () => true }: ToggleTreeCheckedOptions<K>,
): K[] {
	if (strategy === 'independent') {
		const values = [...checked];
		if (!checkable(key)) {
			return values;
		}
		const set = new Set(values);
		if (set.has(key)) {
			set.delete(key);
		} else {
			set.add(key);
		}
		return tree.keys().filter((node) => set.has(node));
	}

	const locked = !checkable(key) || tree.ancestors(key).some((parent) => !checkable(parent));
	const editable = locked
		? []
		: leavesOf(tree, key).filter(
				(leaf) => ![leaf, ...tree.ancestors(leaf).slice(tree.level(key))].some((node) => !checkable(node)),
			);
	if (editable.length === 0) {
		return [...checked];
	}
	const leaves = checkedLeaves(tree, checked);
	const check = !editable.every((leaf) => leaves.has(leaf));
	for (const leaf of editable) {
		if (check) {
			leaves.add(leaf);
		} else {
			leaves.delete(leaf);
		}
	}
	return serializeChecked(tree, leaves, strategy);
}
