/**
 * Stamped on a filter input while its text is the selected label its owner wrote there, so the collection stays
 * unfiltered until the visitor edits the text.
 */
export const SELECTION_TEXT_ATTRIBUTE = 'data-rui-selection-text';

export function readFilterQuery(input: HTMLInputElement | null): string {
	return !input || input.hasAttribute(SELECTION_TEXT_ATTRIBUTE) ? '' : input.value;
}
