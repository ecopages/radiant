import type { TemplateResultLike } from '../types/index.ts';
import { applyBindingToElement } from './bindings.ts';
import { updateRangeContent } from './child-range-update.ts';
import { getRangeParent, insertIntoRange } from './child-range.ts';
import { createBoundaryMarker } from './dom-operations.ts';
import { updateLiveAttributePart } from './live-attribute-update.ts';
import { updateLiveTextContentParts } from './live-text-content-update.ts';
import { HTML_NAMESPACE_URI } from './namespaces.ts';
import { canRenderAsTextNode, isSignalLikeValue, isTemplateResultLike } from './runtime-helpers.ts';
import {
	createLiveAttributePart,
	createLiveTemplateParts,
	getCompiledTemplate,
	normalizeTemplateFragmentNamespaces,
} from './template-compiler.ts';
import type {
	BindingDescriptor,
	CompiledTemplate,
	DeferredPropertyBinding,
	LiveAttributePart,
	LiveChildPart,
	LiveTemplatePart,
	MountedEmpty,
	TemplateInstance,
} from './types.ts';

/** A node of a {@link TemplateTree} by its position in tree order, or `-1` for none. */
type NodeRef = number;

/**
 * A part of a {@link TemplateTreeNode}.
 *
 * @remarks `baked` is the value the tree's DOM already shows for the part, so a mount with the same value writes
 * nothing; `undefined` when it shows none. `text` is the text node a child slot starts with.
 */
type TreePart =
	| {
			baked: unknown;
			binding: Exclude<BindingDescriptor, { kind: 'child' }>;
			element: NodeRef;
			index: number;
			type: 'attribute';
	  }
	| { element: NodeRef; index: number; prefix: string; suffix: string; type: 'text-content' }
	| { baked: unknown; end: NodeRef; index: number; owner: NodeRef; start: NodeRef; text: NodeRef; type: 'child' };

/** One template of a {@link TemplateTree}, its nodes located by {@link NodeRef}. */
type TemplateTreeNode = {
	/** Aligned with `parts`: the nested template a child part starts with, or `null`. */
	children: readonly (TemplateTreeNode | null)[];
	compiled: CompiledTemplate;
	hasTextContent: boolean;
	parts: readonly TreePart[];
	roots: readonly NodeRef[];
};

/**
 * The DOM of a template and of every element template nested in its child parts, built once and cloned whole.
 *
 * @remarks Nested JSX, such as a table row and its cells, is one template per element: mounted one by one, each is
 * cloned, resolved and inserted into its parent's range. A tree does that once per combination of shapes. Each nested
 * template still mounts into its own child range, so an update that changes one child's shape replaces that child
 * alone, as on the general path.
 *
 * The tree also keeps the attribute values and text of the template it was built from. Most of them are constants of
 * the markup, such as a class, so later mounts get them from the clone and write only the values that differ.
 */
export type TemplateTree = {
	/** {@link TemplateTree.content} between two boundary markers, built when a list first mounts the tree. */
	bracketed?: DocumentFragment;
	/** The only root, when it is an element that is not a custom element. */
	plainElement: Element | null;
	content: DocumentFragment;
	/** The namespace context the roots were normalized against. */
	context: string;
	root: TemplateTreeNode;
	steps: NodeSteps;
};

type TrieNode = {
	next?: Map<unknown, TrieNode>;
	tree?: TemplateTree;
};

/** Stands for a child part whose value is not a nested element template. */
const NOT_NESTED = {};
const TRIE_ROOT: TrieNode = {};
const MAX_TRIE_NODES = 4096;
let trieNodeCount = 0;

/**
 * Returns the tree for `template` and the shapes of its nested templates, building it on first use.
 *
 * @remarks Trees are keyed by the namespace context first, since a tree's roots are normalized against it, then by
 * the compiled template of the template and of each nested template, depth first. Past {@link MAX_TRIE_NODES}, a
 * tree is built for each use and not kept, so shapes built from data cannot grow the cache without bound. Templates
 * rooted at a custom element are never nested, so a host's children mount as their own templates.
 */
export function getTemplateTree(template: TemplateResultLike, contextParent: Node | null): TemplateTree {
	const contextElement = contextParent instanceof Element ? contextParent : contextParent?.parentElement;
	const namespace = contextElement?.namespaceURI ?? HTML_NAMESPACE_URI;
	const context = namespace === HTML_NAMESPACE_URI ? namespace : `${namespace} ${contextElement?.localName}`;
	const compiled = getCompiledTemplate(template);
	const recent = compiled.recentTree;

	if (recent && recent.context === context && matchesNestedShapes(recent.root, template)) return recent;

	const contextNode = stepTrie(TRIE_ROOT, context);
	const start = contextNode && stepTrie(contextNode, compiled);
	const leaf = start && walkNestedShapes(template, compiled, start);

	if (!leaf) return buildTemplateTree(template, contextParent, context);
	return (compiled.recentTree = leaf.tree ??= buildTemplateTree(template, contextParent, context));
}

/**
 * Whether the templates nested in `template` have the shapes `node` was built from.
 *
 * @remarks The rows of a list almost always share one combination, so checking the last tree a template used saves
 * walking the trie for each row.
 */
function matchesNestedShapes(node: TemplateTreeNode, template: TemplateResultLike): boolean {
	for (let index = 0; index < node.parts.length; index += 1) {
		const part = node.parts[index]!;
		if (part.type !== 'child') continue;

		const value = template.values[part.index];
		const child = node.children[index];

		if (!child) {
			if (asNestedTemplate(value)) return false;
			continue;
		}

		if (!isTemplateResultLike(value) || value.shapeKey !== child.compiled.shapeKey) return false;
		if (!matchesNestedShapes(child, value)) return false;
	}

	return true;
}

/** Clones a tree and mounts `template` into the clone, its nested templates mounted in their parts. */
export function mountTemplateTree(
	tree: TemplateTree,
	template: TemplateResultLike,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): TemplateInstance {
	const fragment = tree.content.cloneNode(true) as DocumentFragment;
	const nodes = readNodes(fragment.firstChild!, tree.steps);
	return mountTreeInstance(nodes, tree.root, template.values, rootTarget, deferredProperties);
}

/**
 * Mounts `template` as {@link mountTemplateTree} does, into a clone of the tree's {@link TemplateTree.plainElement}.
 *
 * @returns The instance and its element, which the caller inserts.
 */
export function mountPlainElementTree(
	tree: TemplateTree,
	plainElement: Element,
	template: TemplateResultLike,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): { element: Element; instance: TemplateInstance } {
	const element = plainElement.cloneNode(true) as Element;
	const nodes = readNodes(element, tree.steps);
	return { element, instance: mountTreeInstance(nodes, tree.root, template.values, rootTarget, deferredProperties) };
}

/**
 * Mounts `template` as {@link mountTemplateTree} does, between two boundary markers.
 *
 * @returns The instance, its markers, and the fragment that holds them, which the caller inserts in one step.
 */
export function mountBracketedTemplateTree(
	tree: TemplateTree,
	template: TemplateResultLike,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): { end: Text; fragment: DocumentFragment; instance: TemplateInstance; start: Text } {
	const fragment = (tree.bracketed ??= bracketContent(tree.content)).cloneNode(true) as DocumentFragment;
	const start = fragment.firstChild as Text;
	const end = fragment.lastChild as Text;
	const nodes = readNodes(start.nextSibling!, tree.steps);
	const instance = mountTreeInstance(nodes, tree.root, template.values, rootTarget, deferredProperties);
	return { end, fragment, instance, start };
}

function bracketContent(content: DocumentFragment): DocumentFragment {
	const bracketed = content.cloneNode(true) as DocumentFragment;
	bracketed.prepend(createBoundaryMarker());
	bracketed.append(createBoundaryMarker());
	return bracketed;
}

/**
 * How to reach each node of a tree from an earlier one, in tree order: `n` is the next sibling of node `n`, and `~n`
 * the first child of node `n`. The first entry stands for the first root, which the caller supplies.
 *
 * @remarks One DOM read per node, where walking a clone needs several to find its way back up.
 */
type NodeSteps = readonly number[];

function readNodes(first: Node, steps: NodeSteps): Node[] {
	const nodes = new Array<Node>(steps.length);
	nodes[0] = first;

	for (let index = 1; index < steps.length; index += 1) {
		const step = steps[index]!;
		nodes[index] = step < 0 ? nodes[~step]!.firstChild! : nodes[step]!.nextSibling!;
	}

	return nodes;
}

/** Numbers the nodes of `content` in tree order and records the step that reaches each. */
function planNodeSteps(content: DocumentFragment): { order: Map<Node, NodeRef>; steps: NodeSteps } {
	const order = new Map<Node, NodeRef>();
	const steps: number[] = [];
	const walker = document.createTreeWalker(content);

	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const previous = node.previousSibling;
		steps.push(previous ? order.get(previous)! : ~(order.get(node.parentNode!) ?? 0));
		order.set(node, order.size);
	}

	return { order, steps };
}

/** Shared by every empty slot: the state of a range is replaced, never changed, when its content changes. */
const EMPTY: MountedEmpty = { kind: 'empty' };

/**
 * @remarks Applies each value as its part is created. A slot of a fresh clone holds nothing but what the tree gave it,
 * so a value the tree already shows, an empty slot and a nested template skip the general reconcile.
 */
function mountTreeInstance(
	nodes: readonly Node[],
	node: TemplateTreeNode,
	values: readonly unknown[],
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): TemplateInstance {
	const parts = new Array<LiveTemplatePart>(node.parts.length);

	for (let index = 0; index < node.parts.length; index += 1) {
		const part = node.parts[index]!;
		const value = values[part.index];

		if (part.type === 'attribute') {
			const live = createLiveAttributePart(part.binding, nodes[part.element] as Element, part.index);
			parts[index] = live;

			if (part.baked !== undefined && part.baked === value) live.previousValue = value;
			else updateLiveAttributePart(live, value, rootTarget, deferredProperties);
		} else if (part.type === 'text-content') {
			parts[index] = {
				committedText: '',
				element: nodes[part.element] as Element,
				index: part.index,
				prefix: part.prefix,
				subscriptionSerial: 0,
				suffix: part.suffix,
				type: 'text-content',
			};
		} else {
			const live: LiveChildPart = {
				end: refNode(nodes, part.end) as ChildNode | null,
				index: part.index,
				mounted: part.text < 0 ? EMPTY : { kind: 'text', node: nodes[part.text] as Text, written: undefined },
				owner: refNode(nodes, part.owner) as ParentNode | undefined,
				start: refNode(nodes, part.start) as ChildNode | null,
				type: 'child',
			};
			parts[index] = live;
			const child = node.children[index];

			if (child) {
				const nested = (value as TemplateResultLike).values;
				live.mounted = {
					instance: mountTreeInstance(nodes, child, nested, rootTarget, deferredProperties),
					kind: 'template',
				};
			} else if (part.text < 0 ? value !== null : part.baked === undefined || part.baked !== value) {
				live.mounted = updateRangeContent(live, value, live.mounted, rootTarget, deferredProperties);
			}
		}
	}

	if (node.hasTextContent) updateLiveTextContentParts(parts, values, rootTarget);

	return {
		compiled: node.compiled,
		parts,
		rootNodes: node.roots.map((ref) => nodes[ref]!),
		rootTarget,
	};
}

function refNode(nodes: readonly Node[], ref: NodeRef): Node | null | undefined {
	return ref < 0 ? null : nodes[ref];
}

/**
 * Follows the trie by the compiled template of each nested template, depth first, and returns the node for the
 * whole combination, or `undefined` when the trie is full.
 */
function walkNestedShapes(
	template: TemplateResultLike,
	compiled: CompiledTemplate,
	start: TrieNode,
): TrieNode | undefined {
	let node: TrieNode | undefined = start;

	for (const part of compiled.clientParts) {
		if (part.type !== 'child') continue;

		const value = template.values[part.index];
		const nested = asNestedTemplate(value);
		const nestedCompiled = nested ? getCompiledTemplate(nested) : undefined;
		node = stepTrie(node, nestedCompiled ?? NOT_NESTED);
		if (!node) return undefined;

		if (nested && nestedCompiled) {
			node = walkNestedShapes(nested, nestedCompiled, node);
			if (!node) return undefined;
		}
	}

	return node;
}

function stepTrie(node: TrieNode, key: unknown): TrieNode | undefined {
	let next = node.next?.get(key);

	if (!next) {
		if (trieNodeCount >= MAX_TRIE_NODES) return undefined;
		next = {};
		(node.next ??= new Map()).set(key, next);
		trieNodeCount += 1;
	}

	return next;
}

function asNestedTemplate(value: unknown): TemplateResultLike | undefined {
	return isTemplateResultLike(value) && !value.rootLocalName?.includes('-') ? value : undefined;
}

type BuiltTemplate = {
	/** Aligned with `liveParts`: the value written into the DOM for the part, or `undefined`. */
	baked: unknown[];
	children: (BuiltTemplate | null)[];
	compiled: CompiledTemplate;
	fragment: DocumentFragment;
	liveParts: LiveTemplatePart[];
	rootNodes: Node[];
	/** Aligned with `liveParts`: the text node a child slot starts with, or `null`. */
	texts: (Text | null)[];
};

/**
 * @remarks Builds the DOM the general path would build before it applies any value: each template's content is
 * cloned, normalized against its parent, and inserted into its parent's child range. Paths are then read from the
 * root, so they hold for every clone.
 */
function buildTemplateTree(template: TemplateResultLike, contextParent: Node | null, context: string): TemplateTree {
	const built = buildTemplate(template, contextParent);
	const { order, steps } = planNodeSteps(built.fragment);
	return {
		content: built.fragment,
		context,
		plainElement: findPlainElement(built.fragment),
		root: toTreeNode(built, order),
		steps,
	};
}

/** @remarks A custom element is left out: it can move itself in the page, as a popup does, and must leave its place marked. */
function findPlainElement(content: DocumentFragment): Element | null {
	const element = content.firstElementChild;
	const isOnlyRoot = element !== null && content.childNodes.length === 1;
	return isOnlyRoot && !element.localName.includes('-') && !element.hasAttribute('is') ? element : null;
}

function buildTemplate(template: TemplateResultLike, contextParent: Node | null): BuiltTemplate {
	const compiled = getCompiledTemplate(template);
	const fragment = compiled.clientContent.cloneNode(true) as DocumentFragment;
	normalizeTemplateFragmentNamespaces(fragment, contextParent, template.rootLocalName);
	const liveParts = createLiveTemplateParts(fragment, compiled.clientParts);
	const rootNodes = Array.from(fragment.childNodes);
	const baked: unknown[] = [];
	const children: (BuiltTemplate | null)[] = [];
	const texts: (Text | null)[] = [];

	for (const part of liveParts) {
		const value = template.values[part.index];
		let bakedValue: unknown;
		let child: BuiltTemplate | null = null;
		let text: Text | null = null;

		if (part.type === 'attribute') {
			if (canBakeAttribute(part, value, liveParts)) {
				applyBindingToElement(part.element, part.binding, value, { deferredProperties: [] });
				bakedValue = value;
			}
		} else if (part.type === 'child') {
			const nested = asNestedTemplate(value);

			if (nested) {
				child = buildTemplate(nested, getRangeParent(part) ?? contextParent);
				insertIntoRange(part, child.rootNodes);
			} else if (canRenderAsTextNode(value)) {
				text = document.createTextNode(String(value));
				bakedValue = value;
			} else if (isSignalLikeValue(value)) {
				text = document.createTextNode('');
			}

			if (text) insertIntoRange(part, [text]);
		}

		baked.push(bakedValue);
		children.push(child);
		texts.push(text);
	}

	return { baked, children, compiled, fragment, liveParts, rootNodes, texts };
}

/**
 * Whether the tree can hold the value of an attribute part.
 *
 * @remarks Two parts that write one attribute of one element are left to the mount, which writes them in order: a
 * skipped second write would leave the first one's value. `style` is left too, because a content security policy
 * applies to `setAttribute('style')` and not to a clone.
 */
function canBakeAttribute(part: LiveAttributePart, value: unknown, siblings: readonly LiveTemplatePart[]): boolean {
	const { kind, name } = part.binding;
	const isConstant = typeof value === 'boolean' || canRenderAsTextNode(value);
	const attribute = name.toLowerCase();

	if ((kind !== 'attr' && kind !== 'bool') || !isConstant || attribute === 'style') return false;

	return siblings.every(
		(other) =>
			other === part ||
			other.type !== 'attribute' ||
			other.element !== part.element ||
			other.binding.name.toLowerCase() !== attribute ||
			other.binding.kind === 'event' ||
			other.binding.kind === 'native-event',
	);
}

function toTreeNode(built: BuiltTemplate, order: ReadonlyMap<Node, NodeRef>): TemplateTreeNode {
	const ref = (node: Node | null | undefined): NodeRef => (node ? order.get(node)! : -1);

	return {
		children: built.children.map((child) => (child ? toTreeNode(child, order) : null)),
		compiled: built.compiled,
		hasTextContent: built.liveParts.some((live) => live.type === 'text-content'),
		parts: built.liveParts.map((live, position): TreePart => {
			const baked = built.baked[position];

			if (live.type === 'attribute') {
				return {
					baked,
					binding: live.binding,
					element: ref(live.element),
					index: live.index,
					type: 'attribute',
				};
			}
			if (live.type === 'text-content') {
				return {
					element: ref(live.element),
					index: live.index,
					prefix: live.prefix,
					suffix: live.suffix,
					type: 'text-content',
				};
			}
			return {
				baked,
				end: ref(live.end),
				index: live.index,
				owner: ref(live.owner),
				start: ref(live.start),
				text: ref(built.texts[position]),
				type: 'child',
			};
		}),
		roots: built.rootNodes.map(ref),
	};
}
