export { endsWithTextContentOpenTag, stringifyTextContentValue } from '../factory/text-content-value.ts';

/**
 * Writes character data onto a text-content element.
 *
 * `textarea` children are default content, not a live controlled value. When the
 * authored string is unchanged, user edits in `.value` are left alone. A new
 * authored string writes both `.value` and `.defaultValue`.
 * @remarks Match the HTML parser's line ending normalization so an unchanged
 * server-rendered value also preserves edits during hydration.
 */
export function writeTextContentElement(element: Element, text: string): void {
	if (element instanceof HTMLTextAreaElement) {
		const normalized = text.replace(/\r\n?/g, '\n');
		if (element.defaultValue !== normalized) {
			element.defaultValue = normalized;
			element.value = normalized;
		}

		return;
	}

	if (element.textContent !== text) {
		element.textContent = text;
	}
}
