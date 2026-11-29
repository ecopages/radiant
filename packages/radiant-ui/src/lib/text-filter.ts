/**
 * Which differences count: `base` ignores case and accents, `accent` ignores case only, `case` compares exactly.
 */
export type TextFilterSensitivity = 'base' | 'accent' | 'case';

/**
 * Case- and accent-insensitive "contains" matcher for autocomplete filtering.
 *
 * @remarks `base` ignores case; `case` is a literal substring match.
 *
 * @example
 * ```ts
 * textContains('Crème brûlée', 'creme'); // true
 * textContains('Crème brûlée', 'creme', 'accent'); // false
 * ```
 */
export function textContains(text: string, query: string, sensitivity: TextFilterSensitivity = 'base'): boolean {
	if (!query) {
		return true;
	}

	if (sensitivity === 'case') {
		return text.includes(query);
	}

	const collator = createCollator(sensitivity);

	for (let index = 0; index <= text.length - query.length; index += 1) {
		const slice = text.slice(index, index + query.length);
		if (collator.compare(slice, query) === 0) {
			return true;
		}
	}

	return false;
}

/**
 * Case- and accent-insensitive "starts with" matcher, with the sensitivity rules of `textContains`.
 *
 * @remarks Both strings are compared in composed form (NFC), so a label stored with combining accents matches too.
 *
 * @example
 * ```ts
 * textStartsWith('Österreich', 'oster'); // true
 * textStartsWith('Österreich', 'reich'); // false
 * ```
 */
export function textStartsWith(text: string, query: string, sensitivity: TextFilterSensitivity = 'base'): boolean {
	if (!query) {
		return true;
	}

	const composedText = text.normalize('NFC');
	const composedQuery = query.normalize('NFC');
	if (sensitivity === 'case') {
		return composedText.startsWith(composedQuery);
	}

	return createCollator(sensitivity).compare(composedText.slice(0, composedQuery.length), composedQuery) === 0;
}

function createCollator(sensitivity: 'base' | 'accent'): Intl.Collator {
	return new Intl.Collator(undefined, { sensitivity, usage: 'search' });
}
