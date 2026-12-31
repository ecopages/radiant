/**
 * Hydration binding contract shared by SSR serialization and client recovery.
 *
 * Lifecycle overview:
 * 1. `serializeRenderable(..., { mode: 'hydrate' })` writes `data-radiant-jsx-bind-N`
 *    attributes through {@link takeNextHydrationMarkerIndex} and
 *    {@link resolveHydrationMarkerAttributeName}.
 * 2. {@link planTemplateHydrationIndices} resolves the same global namespace for
 *    nested templates and list children.
 * 3. `hydrate(...)` walks markers back to live bindings via the template or iterable path.
 *
 * See `packages/jsx/README.md` → "SSR Marker Lifecycle" for the full walkthrough.
 */
import { isIterableRenderable, isKeyedJsxValue, isTemplateResultLike } from '../types/renderable-guards.ts';
import type { JsxRenderable, TemplateResultLike } from '../types/index.ts';
import { isCustomElementSubtreeRoot } from './hydration-subtree-policy.ts';
import type { BindingKind } from '../types/renderable-types.ts';
import { materializeIterableChildren } from './iterable-snapshot.ts';

/** Attribute prefix used for emitted SSR hydration markers. */
export const ATTRIBUTE_BINDING_PREFIX = 'data-radiant-jsx-bind-';

export type HydrationBinding = {
	/** Binding category used by the hydrator. */
	kind: BindingKind;
	/** DOM attribute or property name that should be reconnected. */
	name: string;
};

/**
 * Placement of one template's interpolation slots within the global SSR marker
 * namespace.
 *
 * Both maps are keyed by template value index: `attributeIndices` gives the marker
 * index written into the DOM, `childBaseIndices` gives the index a child's own
 * subtree starts at.
 */
export type TemplateHydrationIndexPlan = {
	attributeIndices: ReadonlyMap<number, number>;
	childBaseIndices: ReadonlyMap<number, number>;
	nextIndex: number;
};

/**
 * Counts the SSR marker indexes that `value` and everything beneath it consume.
 *
 * Used to skip a nested subtree's slice of the global namespace when a caller
 * needs the index a later sibling starts at.
 *
 * @remarks
 * A hyphenated template is a custom-element subtree root and contributes
 * nothing to the parent namespace. Counting it would shift every later marker.
 * A reactive value contributes nothing either: the server renders its snapshot in
 * a namespace of its own, so a client snapshot of another size cannot shift them.
 */
export function countHydrationMarkers(value: JsxRenderable): number {
	if (value === undefined || value === null || value === false || value === true) {
		return 0;
	}

	if (isKeyedJsxValue(value)) {
		return countHydrationMarkers(value.value);
	}

	if (isTemplateResultLike(value)) {
		if (isCustomElementSubtreeRoot(value.rootLocalName ?? '')) {
			return 0;
		}

		let total = 0;

		for (let index = 0; index < value.values.length; index += 1) {
			total +=
				value.parts[index]?.type === 'attribute'
					? 1
					: countHydrationMarkers(value.values[index] as JsxRenderable);
		}

		return total;
	}

	if (isIterableRenderable(value)) {
		let total = 0;

		for (const child of materializeIterableChildren(value)) {
			total += countHydrationMarkers(child as JsxRenderable);
		}

		return total;
	}

	return 0;
}

/**
 * Maps one template's interpolation slots onto the global SSR marker namespace,
 * starting at `startIndex`.
 *
 * Mirrors the index advancement in `serializeRenderable(..., { mode: 'hydrate' })`:
 * slots are visited in value order, an attribute consumes exactly one index, and a
 * child consumes however many its whole subtree emitted, which is none for a reactive
 * child or a custom-element subtree ({@link countHydrationMarkers}). Hydration can therefore
 * resolve a nested template's markers without having walked the tree in DOM order.
 *
 * @param template Template whose slots are being placed.
 * @param startIndex First global index owned by this template.
 */
export function planTemplateHydrationIndices(
	template: TemplateResultLike,
	startIndex: number,
): TemplateHydrationIndexPlan {
	const attributeIndices = new Map<number, number>();
	const childBaseIndices = new Map<number, number>();
	const state = { nextBindingIndex: startIndex };

	for (let index = 0; index < template.values.length; index += 1) {
		if (template.parts[index]?.type === 'attribute') {
			attributeIndices.set(index, takeNextHydrationMarkerIndex(state));
			continue;
		}

		childBaseIndices.set(index, state.nextBindingIndex);
		state.nextBindingIndex += countHydrationMarkers(template.values[index] as JsxRenderable);
	}

	return { attributeIndices, childBaseIndices, nextIndex: state.nextBindingIndex };
}

/** Resolves the DOM attribute name for a global SSR hydration marker index. */
export function resolveHydrationMarkerAttributeName(globalIndex: number): string {
	return `${ATTRIBUTE_BINDING_PREFIX}${globalIndex}`;
}

/**
 * Whether `element`'s markers do not start at `firstMarker`.
 *
 * @remarks Markers are numbered over the whole view, so content the server rendered differently shifts the numbers of
 * the elements after it. An element's markers count up without a gap, so its first marker and the one before it tell.
 */
export function hasShiftedHydrationMarkers(
	element: Element,
	firstMarker: string,
	firstIndex: number | undefined,
): boolean {
	return (
		!element.hasAttribute(firstMarker) ||
		(!!firstIndex && element.hasAttribute(resolveHydrationMarkerAttributeName(firstIndex - 1)))
	);
}

/** Removes every hydration marker attribute from `element`. */
export function removeHydrationMarkers(element: Element): void {
	for (const name of element.getAttributeNames()) {
		if (name.startsWith(ATTRIBUTE_BINDING_PREFIX)) element.removeAttribute(name);
	}
}

/**
 * Reserves the next global SSR marker index for one template attribute
 * interpolation during depth-first serialization.
 */
export function takeNextHydrationMarkerIndex(state: { nextBindingIndex: number }): number {
	const index = state.nextBindingIndex;
	state.nextBindingIndex += 1;
	return index;
}

/**
 * Parses a serialized hydration descriptor back into its binding metadata.
 *
 * @param value Descriptor produced by {@link serializeBindingDescriptor}.
 * @returns Parsed descriptor, or `undefined` when the value is malformed.
 */
export function parseBindingDescriptor(value: string): Pick<HydrationBinding, 'kind' | 'name'> | undefined {
	const separatorIndex = value.indexOf(':');

	if (separatorIndex === -1) {
		return undefined;
	}

	const kind = value.slice(0, separatorIndex) as BindingKind;
	const name = value.slice(separatorIndex + 1);

	if (!name || !['attr', 'bool', 'event', 'native-event', 'prop', 'ref'].includes(kind)) {
		return undefined;
	}

	return { kind, name };
}

/**
 * Encodes a binding kind and name into the compact descriptor stored in SSR
 * hydration marker attributes.
 *
 * @param kind Binding category to serialize.
 * @param name DOM attribute or property name.
 * @returns Compact descriptor string used in hydration markers.
 */
export function serializeBindingDescriptor(kind: BindingKind, name: string): string {
	return `${kind}:${name}`;
}

function isNamedNodeMapLike(value: NamedNodeMap | undefined | null): value is NamedNodeMap {
	return Boolean(value && typeof value.length === 'number' && typeof value.item === 'function');
}

function getChildElementAt(children: HTMLCollection, index: number): Element | null {
	if (typeof children.item === 'function') {
		return children.item(index);
	}

	return (children as unknown as ArrayLike<Element | null | undefined>)[index] ?? null;
}

/**
 * Returns `true` when `target` contains at least one element with a hydration-binding
 * attribute marker, without looking inside nested custom elements.
 *
 * A host library uses it to tell server output that carries binding descriptors from
 * markup it should render over; fragment hydration uses it to find markers it left behind.
 *
 * @remarks Lives apart from the DOM renderer so a host library can check for server output before any view is
 * built, without importing the renderer.
 *
 * @param target Root element to inspect.
 */
export function hasHydrationMarkers(target: HTMLElement): boolean {
	return containsHydrationMarker(target, false);
}

/**
 * Whether `target` or an element inside it carries a hydration marker, stopping at the first one found.
 *
 * @remarks Incomplete SSR DOM shims may omit a real `NamedNodeMap`, or hand back a `Map` of attributes; those hosts
 * have no Attr markers to recover, so the answer is `false`. Children may be array-like without `item()`.
 *
 * @param intoCustomElements Whether to look inside nested custom elements. A nested custom element's own
 * attributes are always read.
 */
export function containsHydrationMarker(target: Element, intoCustomElements: boolean): boolean {
	return (
		isNamedNodeMapLike(target.attributes) &&
		(hasHydrationMarkerAttribute(target) || childContainsHydrationMarker(target, intoCustomElements))
	);
}

function childContainsHydrationMarker(element: Element, intoCustomElements: boolean): boolean {
	const children = element.children;

	for (let index = 0; index < children.length; index += 1) {
		const child = getChildElementAt(children, index);

		if (
			child &&
			(hasHydrationMarkerAttribute(child) ||
				((intoCustomElements || !isCustomElementSubtreeRoot(child.localName)) &&
					childContainsHydrationMarker(child, intoCustomElements)))
		) {
			return true;
		}
	}

	return false;
}

function hasHydrationMarkerAttribute(element: Element): boolean {
	const attributes = element.attributes;

	if (!isNamedNodeMapLike(attributes)) {
		return false;
	}

	for (let index = 0; index < attributes.length; index += 1) {
		const attribute = attributes.item(index) ?? attributes[index];

		if (typeof attribute?.name === 'string' && attribute.name.startsWith(ATTRIBUTE_BINDING_PREFIX)) {
			return true;
		}
	}

	return false;
}
