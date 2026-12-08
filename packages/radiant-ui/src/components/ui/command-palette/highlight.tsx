import type { JsxRenderable } from '@ecopages/jsx';

/** A run of text, and whether it matched a query token. */
export type HighlightSegment = { text: string; match: boolean };

const NON_WORD = /[^\p{L}\p{N}]+/u;

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Splits `text` into runs, marking the runs that match a token of `query`.
 *
 * @remarks
 * The query is split into tokens on anything that is not a Unicode letter or number, so accented and non-Latin
 * letters count as word characters. Scripts written without spaces match only from the start of a run. A token matches case-insensitively at the start of a word, so `conf`
 * marks the start of `Configuration` and a search engine that matches prefixes is highlighted correctly. Only the
 * matched characters are marked, not the rest of the word. Longer tokens win over their own prefixes. Text with
 * no match, or a query with no token, comes back as one unmarked segment, and adjacent runs are never split.
 */
export function splitHighlight(text: string, query: string): readonly HighlightSegment[] {
	const tokens = [...new Set(query.toLowerCase().split(NON_WORD).filter(Boolean))].sort(
		(left, right) => right.length - left.length,
	);
	if (tokens.length === 0 || text === '') {
		return [{ text, match: false }];
	}

	const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${tokens.map(escapeRegExp).join('|')})`, 'giu');
	const segments: HighlightSegment[] = [];
	let cursor = 0;
	for (const found of text.matchAll(pattern)) {
		const start = found.index;
		if (start > cursor) {
			segments.push({ text: text.slice(cursor, start), match: false });
		}
		segments.push({ text: found[0], match: true });
		cursor = start + found[0].length;
	}
	if (cursor < text.length) {
		segments.push({ text: text.slice(cursor), match: false });
	}
	return segments.length > 0 ? segments : [{ text, match: false }];
}

/**
 * Renders `text` with `<mark>` around the parts that match a token of `query`.
 *
 * @remarks
 * The same matching as {@link splitHighlight}. The palette paints its own results with it; use it in a custom
 * renderer that shows the same items. `<mark>` adds no accessible name of its own, but the palette still names each
 * option from plain text, so a custom option should do the same.
 */
export function highlightText(text: string, query: string): JsxRenderable {
	return (
		<>
			{splitHighlight(text, query).map((segment) => (segment.match ? <mark>{segment.text}</mark> : segment.text))}
		</>
	);
}
