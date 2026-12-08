/** One result the palette lists. `id` is the item's identity; `data` is passed back untouched in `rui-select`. */
export type CommandPaletteItem = {
	id: string;
	label: string;
	description?: string;
	group?: string;
	href?: string;
	data?: unknown;
};

/** What the palette calls to find items. Resolve with the items for `query`, in the order to show them. */
export type CommandPaletteSearch = (
	query: string,
	context: { signal: AbortSignal },
) => Promise<readonly CommandPaletteItem[]>;

/** A heading and its items. `label` is `null` for items that have no group. */
export type CommandPaletteGroup = { label: string | null; items: readonly CommandPaletteItem[] };

/**
 * Groups items by `group` in order of first appearance. Items without a group come first, ungrouped.
 */
export function groupItems(items: readonly CommandPaletteItem[]): CommandPaletteGroup[] {
	const ungrouped: CommandPaletteItem[] = [];
	const byLabel = new Map<string, CommandPaletteItem[]>();
	for (const item of items) {
		if (!item.group) {
			ungrouped.push(item);
			continue;
		}
		const bucket = byLabel.get(item.group);
		if (bucket) {
			bucket.push(item);
		} else {
			byLabel.set(item.group, [item]);
		}
	}
	const groups: CommandPaletteGroup[] = [];
	if (ungrouped.length > 0) {
		groups.push({ label: null, items: ungrouped });
	}
	for (const [label, grouped] of byLabel) {
		groups.push({ label, items: grouped });
	}
	return groups;
}

/** The items in the order the groups list them, which is the order of the options and of keyboard movement. */
export function flattenGroups(groups: readonly CommandPaletteGroup[]): CommandPaletteItem[] {
	return groups.flatMap((group) => group.items);
}
