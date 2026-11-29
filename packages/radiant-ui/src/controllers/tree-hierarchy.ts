import { createTreeCollection, type TreeCollection } from '@/lib/tree-collection';

/**
 * How a tree host finds its items and their hierarchy in the light DOM.
 *
 * @remarks
 * With `groupRole`, the hierarchy is nested: an item's children live in the `[role=groupRole]` element right after
 * it, as in a tree (`treeitem` and `group`). Without it, the items are flat siblings in reading order and
 * `aria-level` (default 1) gives the hierarchy, as in a treegrid: an item's parent is the nearest item before it
 * with a lower level.
 */
export type TreeHierarchyRoles = {
	/** Selector of one item, such as `[role="treeitem"]` or `[role="row"][data-row-id]`. */
	item: string;
	/** Role of the element after a branch item that holds its children, such as `group`. Omit for flat items. */
	groupRole?: string;
};

/** Whether a branch item is open: it has `aria-expanded` other than `false`, or none (always open). */
function isOpen(item: HTMLElement): boolean {
	return item.getAttribute('aria-expanded') !== 'false';
}

function childGroup(item: HTMLElement, groupRole: string): HTMLElement | null {
	const next = item.nextElementSibling;
	return next instanceof HTMLElement && next.getAttribute('role') === groupRole ? next : null;
}

function nestedParent(item: HTMLElement, root: HTMLElement, groupRole: string): HTMLElement | null {
	const group = item.parentElement?.closest<HTMLElement>(`[role="${groupRole}"]`);
	if (!group || !root.contains(group)) {
		return null;
	}
	const parent = group.previousElementSibling;
	return parent instanceof HTMLElement ? parent : null;
}

/**
 * Reads the items under `root` into a tree collection keyed by element.
 *
 * @remarks
 * Read it again after the items change; it holds no live view of the DOM. The collection gives each item's parent,
 * level, position among its siblings, siblings (`children(parent)`) and the visible items (`visibleTreeItems`).
 * Branch items are those with `aria-expanded`.
 *
 * @example
 * ```ts
 * const tree = readTreeHierarchy(this, { item: '[role="treeitem"]', groupRole: 'group' });
 * const parent = tree.parent(item);
 * ```
 */
export function readTreeHierarchy(root: HTMLElement, roles: TreeHierarchyRoles): TreeCollection<HTMLElement> {
	const items = Array.from(root.querySelectorAll<HTMLElement>(roles.item));
	const { groupRole } = roles;
	if (groupRole) {
		return createTreeCollection(
			items.map((item) => ({
				key: item,
				parent: nestedParent(item, root, groupRole),
				branch: item.hasAttribute('aria-expanded'),
			})),
		);
	}

	const path: { item: HTMLElement; level: number }[] = [];
	return createTreeCollection(
		items.map((item) => {
			const level = Number(item.getAttribute('aria-level')) || 1;
			while (path.length > 0 && path[path.length - 1].level >= level) {
				path.pop();
			}
			const parent = path[path.length - 1]?.item ?? null;
			path.push({ item, level });
			return { key: item, parent, branch: item.hasAttribute('aria-expanded') };
		}),
	);
}

/** The items whose ancestors are all open, in reading order: the items keyboard movement reaches. */
export function visibleTreeItems(tree: TreeCollection<HTMLElement>): HTMLElement[] {
	return tree.visible(tree.keys().filter(isOpen));
}

/**
 * Hides what a collapsed item hides: with `groupRole`, the group after each item that has `aria-expanded`; without
 * it, every item under a collapsed one.
 *
 * @remarks Writes `hidden` from `aria-expanded` and nothing else, so call it after changing `aria-expanded`.
 */
export function syncTreeExpanded(tree: TreeCollection<HTMLElement>, roles: TreeHierarchyRoles): void {
	const { groupRole } = roles;
	if (groupRole) {
		for (const item of tree.keys()) {
			const group = item.hasAttribute('aria-expanded') ? childGroup(item, groupRole) : null;
			if (group) {
				group.hidden = !isOpen(item);
			}
		}
		return;
	}
	const visible = new Set(visibleTreeItems(tree));
	for (const item of tree.keys()) {
		item.hidden = !visible.has(item);
	}
}
