import { RAW_TEXT_ELEMENT_NAMES } from './raw-text-element-names.ts';
import {
	isIterableRenderable,
	isJsxNodeLike,
	isKeyedJsxValue,
	resolveReactiveSnapshot,
} from '../types/renderable-guards.ts';
import { rejectAsyncContent } from '../loading.ts';
import { isEmptyChild } from '../warnings/dev-warnings.ts';

/**
 * Elements whose content the HTML parser reads as text rather than markup.
 *
 * @remarks Mirrors the raw text and escapable raw text elements of the HTML spec. A comment marker inside any
 * of them would be literal text, so their children are bound as text instead.
 */
export const TEXT_CONTENT_ELEMENT_NAMES: ReadonlySet<string> = new Set([
	...RAW_TEXT_ELEMENT_NAMES,
	'textarea',
	'title',
]);

/**
 * Flattens a JSX child value to the character data a text-content element should own.
 *
 * Nested templates contribute nothing: browsers treat markup inside `textarea`,
 * `title`, `style`, and `script` as text rather than a node tree.
 */
export function stringifyTextContentValue(value: unknown): string {
	if (isKeyedJsxValue(value)) {
		return stringifyTextContentValue(value.value);
	}

	const resolved = resolveReactiveSnapshot(value);

	if (isEmptyChild(resolved)) {
		return '';
	}

	if (typeof resolved !== 'object') {
		return String(resolved);
	}

	rejectAsyncContent(resolved, 'the text of an element such as <title>, <textarea>, <style> or <script>');

	if (isJsxNodeLike(resolved)) {
		return resolved.outerHTML ?? resolved.textContent ?? '';
	}

	if (!isIterableRenderable(resolved)) {
		return '';
	}

	let text = '';

	for (const child of resolved) {
		text += stringifyTextContentValue(child);
	}

	return text;
}
