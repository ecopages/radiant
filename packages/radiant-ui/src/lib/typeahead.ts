import { textStartsWith } from './text-filter';

/** How long, in milliseconds, a typed character extends the query before the next one starts a new one. */
export const DEFAULT_TYPEAHEAD_TIMEOUT_MS = 500;

export type TypeaheadOptions = {
	/** Milliseconds between two characters before the query starts over. Default `DEFAULT_TYPEAHEAD_TIMEOUT_MS`. */
	timeout?: number;
};

/** The typed query of one collection and the item it points to. */
export type Typeahead = {
	/**
	 * Adds `key` to the query and returns the index of the item it points to, or `-1` when none matches.
	 *
	 * @remarks
	 * The search starts after `currentIndex` and wraps, so a first character moves to the next item that starts with
	 * it. While the query is one character repeated (`s`, `ss`), each press moves to the next item starting with that
	 * character. A longer query (`sw`) keeps the current item when it still matches. Matching ignores case and
	 * accents and leading whitespace in the labels. Pass `-1` as `currentIndex` when no item is active.
	 */
	match(key: string, labels: readonly string[], currentIndex: number): number;
	/** Forgets the query, so the next character starts a new one. */
	reset(): void;
};

/**
 * Creates the type-to-find state of one collection: the WAI-ARIA listbox, menu and tree typeahead.
 *
 * @remarks Pure: it holds the query and the time of the last character, and never reads the DOM.
 *
 * @example
 * ```ts
 * const typeahead = createTypeahead();
 * typeahead.match('s', ['Spain', 'Sweden', 'Switzerland'], 0); // 1
 * typeahead.match('w', ['Spain', 'Sweden', 'Switzerland'], 1); // 1
 * ```
 */
export function createTypeahead({ timeout = DEFAULT_TYPEAHEAD_TIMEOUT_MS }: TypeaheadOptions = {}): Typeahead {
	let query = '';
	let lastKeyAt = Number.NEGATIVE_INFINITY;

	return {
		match(key, labels, currentIndex) {
			const now = Date.now();
			query = now - lastKeyAt > timeout ? key : `${query}${key}`;
			lastKeyAt = now;

			const repeated = isOneCharacterRepeated(query);
			const search = repeated ? key : query;
			const start = repeated ? currentIndex + 1 : Math.max(currentIndex, 0);
			for (let offset = 0; offset < labels.length; offset += 1) {
				const index = (start + offset) % labels.length;
				if (textStartsWith(labels[index].trimStart(), search)) {
					return index;
				}
			}
			return -1;
		},
		reset() {
			query = '';
			lastKeyAt = Number.NEGATIVE_INFINITY;
		},
	};
}

/**
 * Whether a key press types a character for typeahead: one printable character, not whitespace, with no Alt, Ctrl
 * or Meta held. Shift is allowed, so capitals match.
 *
 * @remarks Space is left out because collections use it to select or activate.
 */
export function isTypeaheadKey(event: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>): boolean {
	if (event.altKey || event.ctrlKey || event.metaKey) {
		return false;
	}
	return [...event.key].length === 1 && event.key.trim() !== '';
}

/** @remarks Lowercases each character alone: lowercasing the whole query turns a final capital sigma into `ς`. */
function isOneCharacterRepeated(query: string): boolean {
	const characters = [...query].map((character) => character.toLocaleLowerCase());
	return characters.every((character) => character === characters[0]);
}
