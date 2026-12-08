import type { CommandPaletteItem } from './command-palette-items';

/** What the palette keeps of a selected item: enough to list it again, never `data`. */
export type RecentItem = Pick<CommandPaletteItem, 'id' | 'label' | 'description' | 'group' | 'href'>;

function optionalString(value: unknown): boolean {
	return value === undefined || typeof value === 'string';
}

function isRecentItem(value: unknown): value is RecentItem {
	if (value === null || typeof value !== 'object') {
		return false;
	}
	const entry = value as Record<string, unknown>;
	return (
		typeof entry.id === 'string' &&
		entry.id !== '' &&
		typeof entry.label === 'string' &&
		optionalString(entry.description) &&
		optionalString(entry.group) &&
		optionalString(entry.href)
	);
}

function toRecent(item: CommandPaletteItem): RecentItem {
	const { id, label, description, group, href } = item;
	return { id, label, description, group, href };
}

/**
 * Reads the stored recents, keeping only entries that have the shape of a {@link RecentItem}.
 *
 * @remarks
 * Storage can be unavailable (private mode, a blocked origin), hold text that is not JSON, or hold what another
 * script wrote, so every failure and every malformed entry is dropped instead of thrown.
 */
export function readRecents(storageKey: string, max: number): RecentItem[] {
	if (!storageKey || max <= 0) {
		return [];
	}
	try {
		const raw = localStorage.getItem(storageKey);
		const parsed: unknown = raw === null ? [] : JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter(isRecentItem).map(toRecent).slice(0, max) : [];
	} catch {
		return [];
	}
}

/** Stores `recents`; a quota or private-mode failure is ignored, since recents are a convenience. */
export function writeRecents(storageKey: string, recents: readonly RecentItem[]): void {
	if (!storageKey) {
		return;
	}
	try {
		localStorage.setItem(storageKey, JSON.stringify(recents));
	} catch {
		return;
	}
}

/** Puts `item` first, drops an earlier entry with the same `id`, and keeps the newest `max`. */
export function addRecent(recents: readonly RecentItem[], item: CommandPaletteItem, max: number): RecentItem[] {
	return [toRecent(item), ...recents.filter((recent) => recent.id !== item.id)].slice(0, Math.max(0, max));
}
