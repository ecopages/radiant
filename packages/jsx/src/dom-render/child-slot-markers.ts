import { CHILD_BINDING_END_PREFIX, CHILD_BINDING_START_PREFIX } from './constants.ts';

const CHILD_MARKER_PATTERN = new RegExp(
	`<!--${CHILD_BINDING_START_PREFIX}(\\d+)--><!--${CHILD_BINDING_END_PREFIX}\\d+-->`,
);

/**
 * Splits the literal comment text that a browser leaves inside a text-content element into static chunks and slot
 * indexes.
 */
export function splitTextContentChildMarkers(text: string): (string | number)[] {
	const pieces = text.split(CHILD_MARKER_PATTERN);
	const segments: (string | number)[] = [];

	for (let index = 0; index < pieces.length; index += 2) {
		segments.push(pieces[index] ?? '');
		if (index + 1 < pieces.length) segments.push(Number(pieces[index + 1]));
	}

	return segments;
}

/** Whether `text` contains the start marker of a child binding narrowed to literal text. */
export function hasChildBindingMarkerText(text: string): boolean {
	return text.includes(CHILD_BINDING_START_PREFIX);
}
