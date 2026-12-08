import type { CommandPaletteItem } from './command-palette-items';

/** What the palette keeps of a selected item: enough to list and select it again. `data` is kept only when it is JSON. */
export type RecentItem = Pick<CommandPaletteItem, 'id' | 'label' | 'description' | 'group' | 'href' | 'data'>;

function isPlainObject(value: object): boolean {
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function isJson(value: unknown, ancestors: Set<object>): boolean {
	if (value === null || typeof value === 'string' || typeof value === 'boolean') {
		return true;
	}
	if (typeof value === 'number') {
		return Number.isFinite(value);
	}
	if (typeof value !== 'object' || ancestors.has(value)) {
		return false;
	}
	ancestors.add(value);
	const valid = Array.isArray(value)
		? Array.from({ length: value.length }, (_, index) => value[index]).every((entry) => isJson(entry, ancestors))
		: isPlainObject(value) &&
			Object.getOwnPropertySymbols(value).length === 0 &&
			Object.values(value).every((entry) => isJson(entry, ancestors));
	ancestors.delete(value);
	return valid;
}

/**
 * Whether `value` is plain JSON that `JSON.stringify` and `JSON.parse` give back unchanged: `null`, booleans, finite
 * numbers, strings, arrays and plain objects of those.
 *
 * @remarks
 * `undefined`, functions, symbols, bigints, class instances, non-finite numbers and cycles are not JSON, and neither
 * is an `undefined` array entry or object property, which a round trip turns into `null` or drops. A value that
 * throws while it is inspected, such as a throwing getter or a structure too deep to walk, is not JSON.
 */
export function isJsonValue(value: unknown): boolean {
	try {
		return isJson(value, new Set());
	} catch {
		return false;
	}
}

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

/**
 * @remarks
 * `data` is left out, and the item kept, when it is not JSON, so a recent never throws on write and never comes back
 * as something other than what was selected.
 */
function toRecent(item: CommandPaletteItem): RecentItem {
	const { id, label, description, group, href, data } = item;
	return isJsonValue(data) ? { id, label, description, group, href, data } : { id, label, description, group, href };
}

/**
 * Reads the stored recents, keeping only entries that have the shape of a {@link RecentItem}, and their `data` only
 * when it is JSON.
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
