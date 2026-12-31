import {
	isCommentNode,
	isIterableRenderable,
	isJsxNodeLike,
	isKeyedJsxValue,
	isListRenderable,
	isSignalLikeValue,
	isSubscribableJsxValue,
	isTemplateResultLike,
	mayEmitOrParseRawOuterHtml,
	resolveReactiveSnapshot,
} from '../types/renderable-guards.ts';
import {
	resolveHydrationMarkerAttributeName,
	serializeBindingDescriptor,
	takeNextHydrationMarkerIndex,
} from '../hydration/hydration-bindings.ts';
import { isCustomElementSubtreeRoot } from '../hydration/hydration-subtree-policy.ts';
import { isClientOnlyBinding } from '../hydration/hydration-marker-policy.ts';
import { resolveAttributeText } from '../factory/attribute-normalize.ts';
import { resolveValueBindingKind } from '../factory/binding-defaults.ts';
import { RAW_TEXT_ELEMENT_NAMES } from '../factory/raw-text-element-names.ts';
import { TEXT_CONTENT_ELEMENT_NAMES, stringifyTextContentValue } from '../factory/text-content-value.ts';
import { voidElementNames } from '../factory/void-element-names.ts';
import { REACTIVE_RANGE_END, REACTIVE_RANGE_START } from '../dom-render/constants.ts';
import { escapeAttribute, escapeHtml, serializeComment } from './html-escape.ts';
import type { JsxNodeLike, JsxRenderable, TemplateResultLike } from '../types/index.ts';
import { getLoadingProps, isPromise, rejectAsyncContent } from '../loading.ts';
import { isEmptyChild } from '../warnings/dev-warnings.ts';
import { materializeIterableChildren } from '../hydration/iterable-snapshot.ts';
import { getCachedByShape } from '../shape-cache.ts';

export type SerializeRenderableMode = 'plain' | 'hydrate';

const SVG_HTML_INTEGRATION_POINTS = new Set(['foreignobject', 'desc', 'title']);

export type SerializeRenderableOptions = {
	/** `plain` omits hydration markers; `hydrate` emits binding markers where required. */
	mode: SerializeRenderableMode;
	/** When provided, attribute bindings advance `nextBindingIndex` even in `plain` mode. */
	hydrationBindingState?: { nextBindingIndex: number };
	/**
	 * True when this value is nested under a template or iterable that already
	 * owns the hydrate marker namespace.
	 */
	nestedInParentHydrationNamespace?: boolean;
	/**
	 * The foreign namespace this value sits in, where the browser parses raw-text tags as ordinary elements.
	 *
	 * @remarks Set by a template whose root is `svg` or `math`, and cleared by an SVG `foreignObject`, `desc` or
	 * `title`, whose children the browser parses as HTML again. The same names inside `math` are ordinary MathML
	 * elements and keep the namespace. It follows template roots only: `svg` or `math` written in the static strings of
	 * a transported template does not set it.
	 */
	foreignContent?: 'svg' | 'math';
	/**
	 * Whether this value sits beside other nodes in its parent, so a reactive range needs boundary comments.
	 *
	 * @remarks A template child slot that is its element's only content is bounded by the element, as is a value
	 * inside a reactive range. Items of a list with more than one entry share their parent. Inside a text-content
	 * element, where a comment would be text, {@link SerializeRenderableOptions.inTextContent} keeps the comments
	 * out whatever this says.
	 */
	sharesParent?: boolean;
	/** True inside a text-content element (`textarea`, `title`, raw-text elements), where comments are text. */
	inTextContent?: boolean;
	/**
	 * Optional custom-element renderer invoked before generic template serialization.
	 *
	 * @remarks Receives {@link SerializeRenderableOptions.foreignContent} of the element, so the element's light DOM
	 * and view serialize in the namespace the browser parses them in.
	 */
	renderCustomElementTemplate?: (
		template: TemplateResultLike,
		foreignContent: SerializeRenderableOptions['foreignContent'],
	) => string | undefined;
	/**
	 * Writes a promise or a `Loading` element. Without it, async content throws.
	 *
	 * @remarks Passed in rather than imported, because the browser bundle contains this module and the implementation
	 * needs `node:async_hooks`.
	 */
	serializeAsyncContent?: (value: JsxRenderable, options: SerializeRenderableOptions) => string;
};

/**
 * Serializes a JSX renderable value to an HTML string.
 *
 * @param value JSX value to serialize.
 * @param options Controls hydration markers and custom-element template handling.
 */
export function serializeRenderable(value: JsxRenderable | undefined, options: SerializeRenderableOptions): string {
	if (isEmptyChild(value)) {
		return '';
	}

	if (isKeyedJsxValue(value)) {
		return serializeRenderable(value.value, options);
	}

	if (isSubscribableJsxValue(value)) {
		return serializeReactiveRange(value.getValue(), options);
	}

	if (isSignalLikeValue(value)) {
		return serializeReactiveRange(value.get(), options);
	}

	if (typeof value === 'string') {
		return escapeHtml(value);
	}

	if (typeof value === 'number' || typeof value === 'bigint') {
		return String(value);
	}

	if (isTemplateResultLike(value)) {
		return serializeTemplateResult(value, options);
	}

	if (isJsxNodeLike(value)) {
		return serializeNodeLike(value, options);
	}

	if (isIterableRenderable(value)) {
		const children = materializeIterableChildren(value);
		const childOptions: SerializeRenderableOptions = {
			...options,
			nestedInParentHydrationNamespace: true,
			sharesParent: options.sharesParent === true || children.length > 1,
		};
		let html = '';

		for (const child of children) {
			html += serializeRenderable(child as JsxRenderable, childOptions);
		}

		return html;
	}

	return serializeOther(value, options);
}

function serializeOther(value: JsxRenderable, options: SerializeRenderableOptions): string {
	if (isPromise(value) && options.serializeAsyncContent) return options.serializeAsyncContent(value, options);
	rejectAsyncContent(value, 'a synchronous render');
	return escapeHtml(String(value));
}

/**
 * Serializes the current snapshot of a reactive value as a range of its own.
 *
 * @remarks In hydrate mode the snapshot takes marker indexes from a fresh namespace, so a snapshot that differs
 * from the client's does not shift the indexes of the markers after it; the client hydrates the range from index 0
 * too. A range beside other nodes is wrapped in {@link REACTIVE_RANGE_START} and {@link REACTIVE_RANGE_END}
 * comments, which give the client its server extent whatever its own snapshot holds.
 */
function serializeReactiveRange(snapshot: unknown, options: SerializeRenderableOptions): string {
	if (options.mode !== 'hydrate' || !options.hydrationBindingState) {
		return serializeRenderable(snapshot as JsxRenderable, options);
	}

	const html = serializeRenderable(snapshot as JsxRenderable, {
		...options,
		hydrationBindingState: { nextBindingIndex: 0 },
		sharesParent: false,
	});

	return options.sharesParent && !options.inTextContent
		? `<!--${REACTIVE_RANGE_START}-->${html}<!--${REACTIVE_RANGE_END}-->`
		: html;
}

/**
 * Whether a child value's output depends on {@link SerializeRenderableOptions.sharesParent}: a reactive value, or a
 * list whose items may be reactive. A template resets it for its own children.
 */
function mayNeedRange(value: unknown): boolean {
	return isSubscribableJsxValue(value) || isSignalLikeValue(value) || isListRenderable(value);
}

const MAX_CACHED_ONLY_CHILD_SLOTS = 1000;

/** Only-child flags of each template shape's slots, by shape key, capped by {@link getCachedByShape}. */
const ONLY_CHILD_SLOTS = new Map<string, boolean[]>();

/**
 * Whether the child slot at `index` is its element's only content: it follows an opening tag and a closing tag
 * follows it.
 *
 * @remarks Reads only the static strings, so attribute parts between the tag name and `>` do not matter, and caches
 * the answer per template shape. An answer of `false` when the slot is in fact alone only costs a pair of comments:
 * the client finds ranges by reading the DOM, not by repeating this check.
 */
function isOnlyChildSlot(template: TemplateResultLike, index: number): boolean {
	const flags = getCachedByShape(ONLY_CHILD_SLOTS, template.shapeKey, MAX_CACHED_ONLY_CHILD_SLOTS, () =>
		template.values.map((_, slotIndex) => readOnlyChildSlot(template.strings, slotIndex)),
	);

	return flags[index] === true;
}

function readOnlyChildSlot(strings: readonly string[], index: number): boolean {
	const before = strings[index] ?? '';

	if (!(strings[index + 1] ?? '').startsWith('</') || !before.endsWith('>') || before.endsWith('/>')) {
		return false;
	}

	for (let stringIndex = index; stringIndex >= 0; stringIndex -= 1) {
		const text = strings[stringIndex] ?? '';
		const tagStart = text.lastIndexOf('<');

		if (tagStart !== -1) {
			const tagName = /^<([a-zA-Z][^\s/>]*)/.exec(text.slice(tagStart))?.[1];
			return tagName !== undefined && !voidElementNames.has(tagName.toLowerCase());
		}
	}

	return false;
}

/**
 * @remarks A nested hyphenated tag does not take indexes from the parent
 * namespace. Registered hosts already return through the custom-element
 * renderer; unregistered tags serialize as plain markup so later siblings keep
 * the indexes the client planner assigns.
 */
function serializeTemplateResult(template: TemplateResultLike, options: SerializeRenderableOptions): string {
	if (options.renderCustomElementTemplate) {
		const customElementHtml = options.renderCustomElementTemplate(template, options.foreignContent);

		if (customElementHtml !== undefined) {
			return customElementHtml;
		}
	}

	const nestedCustomElementRoot =
		options.nestedInParentHydrationNamespace === true && isCustomElementSubtreeRoot(template.rootLocalName ?? '');
	const rootLocalName = template.rootLocalName?.toLowerCase();
	const childOptions: SerializeRenderableOptions = {
		...options,
		nestedInParentHydrationNamespace: true,
		foreignContent: childForeignContent(rootLocalName, options.foreignContent),
		inTextContent: options.inTextContent === true || TEXT_CONTENT_ELEMENT_NAMES.has(rootLocalName ?? ''),
		sharesParent: false,
		...(nestedCustomElementRoot ? { mode: 'plain' as const, hydrationBindingState: undefined } : {}),
	};
	if (rootLocalName && RAW_TEXT_ELEMENT_NAMES.has(rootLocalName)) {
		const rawTextHtml = serializeRawTextTemplate(
			template,
			childOptions,
			rootLocalName,
			options.foreignContent !== undefined,
		);

		if (rawTextHtml !== undefined) {
			return rawTextHtml;
		}
	}

	const html = serializeTemplateParts(template, childOptions);
	return rootLocalName === 'textarea' && !options.foreignContent ? preserveTextareaLeadingNewline(html) : html;
}

/** @remarks The HTML parser discards the first newline immediately after a textarea's opening tag. */
function preserveTextareaLeadingNewline(html: string): string {
	const openingTagEnd = findOpeningTagEnd(html, 'textarea');
	if (openingTagEnd === undefined) return html;
	const contentStart = openingTagEnd + 1;
	const firstCharacter = html[contentStart];
	return firstCharacter === '\n' || firstCharacter === '\r'
		? `${html.slice(0, contentStart)}\n${html.slice(contentStart)}`
		: html;
}

/**
 * Joins a template's static strings with its serialized parts.
 *
 * @remarks A child slot that is not its element's only content tells its value so, which wraps a reactive value
 * in range comments.
 */
function serializeTemplateParts(template: TemplateResultLike, childOptions: SerializeRenderableOptions): string {
	const marksRanges = childOptions.mode === 'hydrate' && !childOptions.inTextContent;
	let sharedOptions: SerializeRenderableOptions | undefined;
	let html = '';

	for (let index = 0; index < template.values.length; index += 1) {
		const part = template.parts[index];

		html += template.strings[index] ?? '';
		html +=
			part && part.type !== 'child'
				? serializeTemplatePart(part, resolveReactiveSnapshot(template.values[index]), childOptions)
				: serializeRenderable(
						template.values[index] as JsxRenderable,
						marksRanges && mayNeedRange(template.values[index]) && !isOnlyChildSlot(template, index)
							? (sharedOptions ??= { ...childOptions, sharesParent: true })
							: childOptions,
					);
	}

	html += template.strings[template.strings.length - 1] ?? '';
	return html;
}

/**
 * The foreign namespace the children of a `rootLocalName` element sit in, given the one the element sits in.
 *
 * @remarks An SVG `foreignObject`, `desc` or `title` is an HTML integration point: the browser parses its children
 * as HTML. Under `math` the same names are ordinary MathML elements and stay foreign.
 */
export function childForeignContent(
	rootLocalName: string | undefined,
	foreignContent: SerializeRenderableOptions['foreignContent'],
): SerializeRenderableOptions['foreignContent'] {
	if (rootLocalName === 'svg' || rootLocalName === 'math') {
		return rootLocalName;
	}

	return foreignContent === 'svg' && rootLocalName !== undefined && SVG_HTML_INTEGRATION_POINTS.has(rootLocalName)
		? undefined
		: foreignContent;
}

/**
 * Serializes a raw-text element by joining its content, static and dynamic, and escaping the joined text once.
 *
 * @remarks Joining first means a closing tag split across children or across static and dynamic content is still
 * escaped. Returns `undefined` when the template is not shaped like `<tag ...>children</tag>` with child parts
 * last; the caller then serializes it as ordinary content, which entity-escapes dynamic text.
 */
function serializeRawTextTemplate(
	template: TemplateResultLike,
	options: SerializeRenderableOptions,
	elementName: string,
	foreignContent: boolean,
): string | undefined {
	const childIndexes = template.parts.flatMap((part, index) => (part?.type === 'child' ? [index] : []));
	const firstChildIndex = childIndexes[0];
	const lastChildIndex = childIndexes[childIndexes.length - 1];
	if (
		firstChildIndex === undefined ||
		lastChildIndex === undefined ||
		template.parts.slice(firstChildIndex, lastChildIndex + 1).some((part) => part?.type !== 'child') ||
		lastChildIndex !== template.parts.length - 1
	) {
		return undefined;
	}

	let openingAndContentPrefix = '';
	for (let index = 0; index < firstChildIndex; index += 1) {
		openingAndContentPrefix += template.strings[index] ?? '';
		openingAndContentPrefix += serializeTemplatePart(
			template.parts[index],
			resolveReactiveSnapshot(template.values[index]),
			options,
		);
	}
	openingAndContentPrefix += template.strings[firstChildIndex] ?? '';
	const openingTagEnd = findOpeningTagEnd(openingAndContentPrefix, elementName);
	if (openingTagEnd === undefined) {
		return undefined;
	}

	let rawText = openingAndContentPrefix.slice(openingTagEnd + 1);
	for (let index = firstChildIndex; index <= lastChildIndex; index += 1) {
		rawText += stringifyTextContentValue(template.values[index]);
		if (index < lastChildIndex) {
			rawText += template.strings[index + 1] ?? '';
		}
	}

	const closingSuffix = template.strings[template.strings.length - 1] ?? '';
	const closingTagStart = findRawTextClosingTagStart(closingSuffix, elementName);
	if (closingTagStart === undefined) {
		return undefined;
	}

	rawText += closingSuffix.slice(0, closingTagStart);
	return `${openingAndContentPrefix.slice(0, openingTagEnd + 1)}${escapeRawTextElementText(elementName, rawText, foreignContent)}${closingSuffix.slice(closingTagStart)}`;
}

function findOpeningTagEnd(html: string, elementName: string): number | undefined {
	const openingTag = new RegExp(`<${elementName}(?=[\\s/>])`, 'i').exec(html);
	if (openingTag?.index === undefined) {
		return undefined;
	}

	let quote: '"' | "'" | undefined;
	for (let index = openingTag.index + openingTag[0].length; index < html.length; index += 1) {
		const character = html[index];
		if (quote) {
			if (character === quote) {
				quote = undefined;
			}
			continue;
		}
		if (character === '"' || character === "'") {
			quote = character;
			continue;
		}
		if (character === '>') {
			return index;
		}
	}

	return undefined;
}

/**
 * @remarks Takes the last match: earlier `</tag>` sequences in the suffix are raw text that the caller escapes.
 */
function findRawTextClosingTagStart(html: string, elementName: string): number | undefined {
	const closingTag = new RegExp(`</${elementName}\\s*>`, 'gi');
	let closingTagStart: number | undefined;
	for (const match of html.matchAll(closingTag)) {
		closingTagStart = match.index;
	}
	return closingTagStart;
}

/**
 * Escapes the joined text of a raw-text element for the context it is parsed in.
 *
 * @remarks In HTML the content is raw text: the parser only looks for `</{tag}` followed by whitespace, `/` or
 * `>`, so that sequence is the only one rewritten, and CSS such as `@media (width < 600px)` or script such as
 * `a < b` stays byte-identical. Inside `svg` or `math` the same tags are ordinary elements, so `<` would open a
 * tag; there the text is entity-escaped, which the parser decodes back to the original characters.
 */
function escapeRawTextElementText(elementName: string, value: string, foreignContent: boolean): string {
	if (foreignContent) {
		return escapeHtml(value);
	}

	return value.replace(new RegExp(`</(?=${elementName}[\\s/>])`, 'gi'), '<\\/');
}

function serializeTemplatePart(
	part: TemplateResultLike['parts'][number] | undefined,
	value: unknown,
	options: SerializeRenderableOptions,
): string {
	if (!part || part.type === 'child') {
		return serializeRenderable(value as JsxRenderable, options);
	}

	const kind = resolveValueBindingKind(part.kind, value);
	const hydrationState = options.hydrationBindingState;
	const bindingIndex = hydrationState ? takeNextHydrationMarkerIndex(hydrationState) : 0;
	const hydrationMarker =
		options.mode === 'hydrate' && hydrationState
			? ` ${resolveHydrationMarkerAttributeName(bindingIndex)}="${serializeBindingDescriptor(kind, part.name)}"`
			: '';

	if (isClientOnlyBinding(kind)) return hydrationMarker;

	const text = resolveAttributeText(part.name, value, kind === 'bool');
	if (text === undefined) return hydrationMarker;
	return kind === 'bool' && text === ''
		? `${hydrationMarker} ${part.name}`
		: `${hydrationMarker} ${part.name}="${escapeAttribute(text)}"`;
}

function serializeNodeLike(node: JsxNodeLike, options: SerializeRenderableOptions): string {
	if (options.serializeAsyncContent && getLoadingProps(node)) {
		return options.serializeAsyncContent(node, options);
	}

	if (isCommentNode(node)) {
		return serializeComment(node.textContent ?? '');
	}

	const outerHTML = node.outerHTML;

	if (typeof outerHTML === 'string') {
		return mayEmitOrParseRawOuterHtml(node) ? outerHTML : escapeHtml(outerHTML);
	}

	if (node.nodeType === 3) {
		return escapeHtml(node.textContent ?? '');
	}

	if (Array.isArray(node.childNodes)) {
		return node.childNodes.map((child) => serializeNodeLike(child, options)).join('');
	}

	return escapeHtml(node.textContent ?? '');
}
