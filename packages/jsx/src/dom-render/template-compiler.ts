import { ATTRIBUTE_BINDING_PREFIX } from '../hydration/hydration-bindings.ts';
import { createBoundaryMarker } from './dom-operations.ts';
import { getElementNamespace, HTML_NAMESPACE_URI, setElementAttributeValue } from './namespaces.ts';
import { getNodeAtPath, getNodePath } from './path-utils.ts';
import { CHILD_BINDING_END_PREFIX, CHILD_BINDING_START_PREFIX } from './constants.ts';
import { hasChildBindingMarkerText, splitTextContentChildMarkers } from './child-slot-markers.ts';
import { TEXT_CONTENT_ELEMENT_NAMES } from '../factory/text-content-value.ts';
import { getCachedByShape } from '../shape-cache.ts';
import type { TemplateResultLike } from '../types/index.ts';
import type {
	BindingDescriptor,
	ChildTemplatePart,
	ClientTemplatePart,
	CompiledTemplate,
	LiveAttributePart,
	LiveTemplatePart,
	TemplatePart,
	TextContentTemplatePart,
} from './types.ts';

const MAX_CACHED_TEMPLATES = 1000;

/**
 * Compiled blueprints keyed by template shape.
 *
 * Every `jsx(...)` call allocates a fresh `strings` array, so identity-based caching
 * would never hit across calls — the shape key is what makes reuse possible. The key
 * is computed once by the factory and carried on the result. Entries are bounded like
 * the SSR shape caches so data-derived shapes cannot grow the cache without bound.
 */
const TEMPLATE_CACHE_BY_SHAPE = new Map<string, CompiledTemplate>();

/** Returns compiled metadata for a template shape, compiling and caching on first use. */
/**
 * @remarks A hit in a cache under half full returns without allocating, since a re-render looks up one template per
 * element; past that, {@link getCachedByShape} also keeps the entry recently used.
 */
export function getCompiledTemplate(template: TemplateResultLike): CompiledTemplate {
	const cached = TEMPLATE_CACHE_BY_SHAPE.get(template.shapeKey);
	if (cached !== undefined && TEMPLATE_CACHE_BY_SHAPE.size <= MAX_CACHED_TEMPLATES / 2) return cached;

	return getCachedByShape(TEMPLATE_CACHE_BY_SHAPE, template.shapeKey, MAX_CACHED_TEMPLATES, () =>
		compileTemplate(template),
	);
}

function compileTemplate(template: TemplateResultLike): CompiledTemplate {
	const htmlParts: string[] = [];
	const bindings = new Map<number, BindingDescriptor>();

	for (let index = 0; index < template.values.length; index += 1) {
		const part = template.parts[index];

		htmlParts.push(template.strings[index] ?? '');

		if (part?.type === 'attribute') {
			htmlParts.push(` ${ATTRIBUTE_BINDING_PREFIX}${index}="${part.kind}:${part.name}"`);
			bindings.set(index, { kind: part.kind, name: part.name });
			continue;
		}

		htmlParts.push(`<!--${CHILD_BINDING_START_PREFIX}${index}-->`, `<!--${CHILD_BINDING_END_PREFIX}${index}-->`);
		bindings.set(index, { kind: 'child' });
	}

	htmlParts.push(template.strings[template.strings.length - 1] ?? '');

	const blueprint = document.createElement('template');
	blueprint.innerHTML = htmlParts.join('');

	const parts = collectTemplateParts(blueprint.content, bindings);
	const client = createClientContent(blueprint.content, parts);
	return {
		blueprint,
		clientContent: client.content,
		clientParts: client.parts,
		parts,
		shapeKey: template.shapeKey,
		structureKey: getFactoryStructureKey(template.shapeKey),
	};
}

/**
 * The part of a factory shape key that does not name attributes: the tag and how many child slots follow.
 *
 * @remarks Factory keys start with `\u0001`, the tag, then one `\u0002`-separated token per part, where `c` is a child
 * slot. Keys of transported templates carry no such structure, so they have none.
 */
function getFactoryStructureKey(shapeKey: string): string | undefined {
	if (!shapeKey.startsWith('\u0001')) return undefined;

	const tokens = shapeKey.split('\u0002');
	return `${tokens[0]}\u0002${tokens.filter((token, index) => index > 0 && token === 'c').length}`;
}

/** Repairs the namespace of a cloned template root before live part resolution. */
export function normalizeTemplateFragmentNamespaces(
	fragment: DocumentFragment,
	contextParent: Node | null,
	rootLocalName: string | undefined,
): void {
	const contextElement = contextParent instanceof Element ? contextParent : contextParent?.parentElement;
	const contextNamespace = contextElement?.namespaceURI ?? HTML_NAMESPACE_URI;
	const contextLocalName = contextElement?.localName;
	const rootElement = fragment.firstElementChild;

	if (!rootElement) {
		return;
	}

	const authoredRootLocalName = rootLocalName ?? rootElement.localName;
	const expectedAuthoredNamespace = getElementNamespace(contextNamespace, contextLocalName, authoredRootLocalName);

	if (rootElement.namespaceURI === expectedAuthoredNamespace && rootElement.localName === authoredRootLocalName) {
		return;
	}

	fragment.replaceChild(
		recreateElementInNamespace(rootElement, expectedAuthoredNamespace, authoredRootLocalName),
		rootElement,
	);
}

type ClientChildBounds = {
	end: ChildNode | null;
	owner: ParentNode | null;
	part: ChildTemplatePart;
	start: ChildNode | null;
};

/**
 * Copies `content` for client mounts: attribute markers removed and child comment markers replaced by as few text
 * markers as the slots need (see {@link CompiledTemplate.clientContent}).
 */
function createClientContent(
	content: DocumentFragment,
	parts: readonly TemplatePart[],
): { content: DocumentFragment; parts: ClientTemplatePart[] } {
	const clientContent = content.cloneNode(true) as DocumentFragment;
	const childParts = parts.filter((part): part is ChildTemplatePart => part.type === 'child');
	const comments = new Map<Node, ChildTemplatePart>();
	const groups = new Map<ParentNode, ChildTemplatePart[]>();

	for (const part of parts) {
		if (part.type !== 'attribute') continue;
		const element = getNodeAtPath(clientContent, part.path);
		if (element instanceof Element) element.removeAttribute(part.markerName);
	}

	for (const part of childParts) {
		const startNode = getNodeAtPath(clientContent, part.startPath);
		const endNode = getNodeAtPath(clientContent, part.endPath);
		if (!startNode || !endNode || !startNode.parentNode) continue;
		comments.set(startNode, part);
		comments.set(endNode, part);
		const group = groups.get(startNode.parentNode) ?? [];
		group.push(part);
		groups.set(startNode.parentNode, group);
	}

	const bounds = new Map<ChildTemplatePart, ClientChildBounds>();

	for (const [parent, group] of groups) {
		const ordered = readSlotOnlyChildren(parent, comments);

		if (ordered) {
			const markers = ordered.slice(1).map(() => createBoundaryMarker());
			parent.replaceChildren(...markers);
			ordered.forEach((part, index) => {
				bounds.set(part, {
					end: markers[index] ?? null,
					owner: ordered.length === 1 ? parent : null,
					part,
					start: index > 0 ? markers[index - 1]! : null,
				});
			});
			continue;
		}

		for (const part of group) {
			const start = createBoundaryMarker();
			const end = createBoundaryMarker();
			(getNodeAtPath(clientContent, part.startPath) as ChildNode).replaceWith(start);
			(getNodeAtPath(clientContent, part.endPath) as ChildNode).replaceWith(end);
			bounds.set(part, { end, owner: null, part, start });
		}
	}

	const clientParts = parts.map((part): ClientTemplatePart => {
		if (part.type !== 'child') return part;
		const bound = bounds.get(part);
		return {
			endPath: bound?.end ? getNodePath(clientContent, bound.end) : null,
			index: part.index,
			ownerPath: bound?.owner ? getNodePath(clientContent, bound.owner as Node) : null,
			startPath: bound?.start ? getNodePath(clientContent, bound.start) : null,
			type: 'child',
		};
	});

	return { content: clientContent, parts: clientParts };
}

/**
 * Whether slots that fill `parent` can use its edges as their bounds instead of boundary markers.
 *
 * @remarks Only a native element qualifies. Slots at the top of a fragment change parent when the fragment is
 * inserted, and a custom element may manage its own children (and Radiant reads the markers inside a host), so
 * both keep full markers. Client mounts and hydration both follow it.
 */
export function canSlotsUseParentBounds(parent: Node): parent is Element {
	return parent instanceof Element && !parent.localName.includes('-') && !parent.hasAttribute('is');
}

/**
 * Returns the slots of `parent` in order when its children are only their start and end comments, in pairs, and
 * {@link canSlotsUseParentBounds} allows it.
 */
function readSlotOnlyChildren(
	parent: ParentNode,
	comments: ReadonlyMap<Node, ChildTemplatePart>,
): ChildTemplatePart[] | undefined {
	if (!canSlotsUseParentBounds(parent)) return undefined;

	const ordered: ChildTemplatePart[] = [];
	const nodes = parent.childNodes;

	if (nodes.length === 0 || nodes.length % 2 !== 0) return undefined;

	for (let index = 0; index < nodes.length; index += 2) {
		const part = comments.get(nodes[index]!);
		if (!part || comments.get(nodes[index + 1]!) !== part) return undefined;
		ordered.push(part);
	}

	return ordered;
}

/**
 * @remarks Every field a mounted part usually gains is set here, so all parts share one object layout and none grows
 * after its creation.
 */
export function createLiveAttributePart(
	binding: LiveAttributePart['binding'],
	element: Element,
	index: number,
): LiveAttributePart {
	return {
		binding,
		element,
		handleEvent: undefined,
		index,
		previousValue: undefined,
		source: undefined,
		subscriptionSerial: 0,
		type: 'attribute',
		subscription: undefined,
	};
}

/** Resolves {@link CompiledTemplate.clientParts} into live DOM references for a fresh clone of `clientContent`. */
export function createLiveTemplateParts(
	fragment: DocumentFragment,
	parts: readonly ClientTemplatePart[],
): LiveTemplatePart[] {
	const liveParts: LiveTemplatePart[] = [];

	for (const part of parts) {
		if (part.type === 'child') {
			const start = part.startPath ? getNodeAtPath(fragment, part.startPath) : null;
			const end = part.endPath ? getNodeAtPath(fragment, part.endPath) : null;
			const owner = part.ownerPath ? getNodeAtPath(fragment, part.ownerPath) : null;

			if (start === undefined || end === undefined || (!start && !end && !(owner instanceof Element))) continue;

			liveParts.push({
				end: end as ChildNode | null,
				index: part.index,
				mounted: { kind: 'empty' },
				owner: owner instanceof Element ? owner : undefined,
				start: start as ChildNode | null,
				type: 'child',
			});
			continue;
		}

		const element = getNodeAtPath(fragment, part.path);
		if (!(element instanceof Element)) continue;

		liveParts.push(
			part.type === 'attribute'
				? createLiveAttributePart(part.binding, element, part.index)
				: {
						committedText: '',
						element,
						index: part.index,
						prefix: part.prefix,
						subscriptionSerial: 0,
						suffix: part.suffix,
						type: 'text-content',
					},
		);
	}

	return liveParts;
}

function collectTemplateParts(
	fragment: DocumentFragment,
	bindings: ReadonlyMap<number, BindingDescriptor>,
): TemplatePart[] {
	const textContentParts = collectTextContentParts(fragment);
	return [
		...collectAttributeParts(fragment, bindings),
		...collectChildParts(fragment, bindings),
		...textContentParts,
	];
}

function collectAttributeParts(
	fragment: DocumentFragment,
	bindings: ReadonlyMap<number, BindingDescriptor>,
): TemplatePart[] {
	const parts: TemplatePart[] = [];
	const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_ELEMENT);
	let currentNode = walker.nextNode();

	while (currentNode) {
		const element = currentNode as Element;
		const attributes = Array.from(element.attributes);

		for (const attribute of attributes) {
			if (!attribute.name.startsWith(ATTRIBUTE_BINDING_PREFIX)) {
				continue;
			}

			const index = Number(attribute.name.slice(ATTRIBUTE_BINDING_PREFIX.length));
			const binding = bindings.get(index);

			if (!binding || binding.kind === 'child') {
				continue;
			}

			parts.push({
				binding,
				index,
				markerName: attribute.name,
				path: getNodePath(fragment, element),
				type: 'attribute',
			});
		}

		currentNode = walker.nextNode();
	}

	return parts;
}

function collectChildParts(
	fragment: DocumentFragment,
	bindings: ReadonlyMap<number, BindingDescriptor>,
): TemplatePart[] {
	const childMarkers = new Map<number, Partial<ChildTemplatePart>>();
	const commentWalker = document.createTreeWalker(fragment, NodeFilter.SHOW_COMMENT);
	let commentNode = commentWalker.nextNode();

	while (commentNode) {
		const comment = commentNode as Comment;

		if (comment.data.startsWith(CHILD_BINDING_START_PREFIX)) {
			const index = Number(comment.data.slice(CHILD_BINDING_START_PREFIX.length));
			const marker = childMarkers.get(index) ?? { index, type: 'child' };
			marker.startPath = getNodePath(fragment, comment);
			childMarkers.set(index, marker);
		}

		if (comment.data.startsWith(CHILD_BINDING_END_PREFIX)) {
			const index = Number(comment.data.slice(CHILD_BINDING_END_PREFIX.length));
			const marker = childMarkers.get(index) ?? { index, type: 'child' };
			marker.endPath = getNodePath(fragment, comment);
			childMarkers.set(index, marker);
		}

		commentNode = commentWalker.nextNode();
	}

	const parts: TemplatePart[] = [];
	for (const [index, marker] of childMarkers) {
		const binding = bindings.get(index);

		if (binding?.kind !== 'child' || !marker.startPath || !marker.endPath) {
			continue;
		}

		parts.push({
			endPath: marker.endPath,
			index,
			startPath: marker.startPath,
			type: 'child',
		});
	}

	return parts;
}

/**
 * Recovers child bindings whose comment markers were parsed as literal text inside an HTML text-content element.
 *
 * @remarks In every other element the markers stay comment nodes and {@link collectChildParts} finds them. Inside a
 * text-content element the parser leaves their source text in the element's text, which names the slots in document
 * order and also gives each slot's surrounding static text.
 */
function collectTextContentParts(fragment: DocumentFragment): TextContentTemplatePart[] {
	const parts: TextContentTemplatePart[] = [];
	const textContentHosts = new Set<Element>();
	const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
	let node = walker.nextNode();

	while (node) {
		const textNode = node as Text;
		const parent = textNode.parentNode;

		if (
			hasChildBindingMarkerText(textNode.data) &&
			parent instanceof Element &&
			parent.namespaceURI === HTML_NAMESPACE_URI &&
			TEXT_CONTENT_ELEMENT_NAMES.has(parent.localName)
		) {
			textContentHosts.add(parent);
		}

		node = walker.nextNode();
	}

	for (const host of textContentHosts) collectTextContentHostParts(fragment, host, parts);
	parts.sort((left, right) => left.index - right.index);
	return parts;
}

function collectTextContentHostParts(
	fragment: DocumentFragment,
	host: Element,
	parts: TextContentTemplatePart[],
): void {
	const segments = splitTextContentChildMarkers(host.textContent ?? '');
	const slots: { index: number; prefix: string }[] = [];
	const staticTexts: string[] = [];
	let prefix = '';

	for (const segment of segments) {
		if (typeof segment === 'number') {
			slots.push({ index: segment, prefix });
			prefix = '';
		} else {
			staticTexts.push(segment);
			prefix += segment;
		}
	}

	if (slots.length === 0) return;

	const path = getNodePath(fragment, host);
	const lastSlot = slots.length - 1;

	slots.forEach((slot, position) => {
		parts.push({
			index: slot.index,
			path,
			prefix: slot.prefix,
			suffix: position === lastSlot ? prefix : '',
			type: 'text-content',
		});
	});

	host.textContent = staticTexts.join('');
}

function recreateElementInNamespace(element: Element, namespace: string, localName: string): Element {
	const replacement = document.createElementNS(namespace, localName);

	for (const attribute of Array.from(element.attributes)) {
		if (attribute.namespaceURI) {
			replacement.setAttributeNS(attribute.namespaceURI, attribute.name, attribute.value);
			continue;
		}

		setElementAttributeValue(replacement, attribute.name, attribute.value);
	}

	replacement.append(...element.childNodes);

	return replacement;
}
