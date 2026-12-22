import { createNodesFromJsxNodeLike } from './dom-operations.ts';
import { getNodeAtPath, getPathKey } from './path-utils.ts';
import { canSlotsUseParentBounds, getCompiledTemplate } from './template-compiler.ts';
import {
	canRenderAsTextNode,
	isIterableRenderable,
	isJsxNodeLike,
	isReactiveChildSource,
	isTemplateResultLike,
	resolveReactiveSnapshot,
	unwrapKeyedValue,
} from './runtime-helpers.ts';
import {
	CHILD_BINDING_END_PREFIX,
	CHILD_BINDING_START_PREFIX,
	REACTIVE_RANGE_END,
	REACTIVE_RANGE_START,
} from './constants.ts';
import { materializeIterableChildren } from '../hydration/iterable-snapshot.ts';
import { isListRenderable } from '../types/renderable-guards.ts';
import type { ChildTemplatePart, CompiledTemplate, TemplatePart } from './types.ts';
import { isSkippedFunction, isEmptyChild } from '../warnings/dev-warnings.ts';

/** Mapping between a compiled child binding and the concrete node slice found in hydrated DOM. */
export type HydratedChildRange = {
	actualStartIndex: number;
	blueprintStartIndex: number;
	nodeCount: number;
	parentPath: number[];
	/**
	 * True when the server wrapped the slice in {@link REACTIVE_RANGE_START} and {@link REACTIVE_RANGE_END}
	 * comments, which sit just before and just after it.
	 */
	commented?: boolean;
	/** True when the parent element bounds the slice, so the range needs no boundary markers of its own. */
	owned?: boolean;
};

/** One slot of a {@link HydrationParentGroup}, in blueprint order. */
type HydrationSlot = {
	part: ChildTemplatePart;
	blueprintStartIndex: number;
	/** Static nodes between the previous slot, or the parent's start, and this slot in server HTML. */
	staticNodesBefore: number;
};

/** The slots that share one parent element of a template. */
type HydrationParentGroup = {
	parentPath: number[];
	/** True when the group's single slot is the element's only content, so the element bounds its range. */
	onlyChild: boolean;
	/** True when an only-child slot can use the element as its range, by {@link canSlotsUseParentBounds}. */
	owned: boolean;
	slots: readonly HydrationSlot[];
};

/**
 * What hydration needs to know about a template shape that does not depend on its values.
 *
 * @remarks Computed once per compiled template and reused for every instance, so hydrating a long list of rows
 * pays for grouping, path keys and ordering once rather than once per row.
 */
export type HydrationLayout = {
	/** Attribute and text-content parts, which resolve against the host before the child ranges. */
	elementParts: readonly TemplatePart[];
	groups: readonly HydrationParentGroup[];
	/**
	 * Child parts in the order they hydrate: parents by path key, and within a parent the last slot first.
	 *
	 * @remarks An empty child shares the following child's DOM index, and hydrating a slot inserts boundary markers
	 * after the nodes of the slots before it, so recovering later slots first keeps earlier indexes valid.
	 */
	hydrationOrder: readonly ChildTemplatePart[];
};

const HYDRATION_LAYOUTS = new WeakMap<CompiledTemplate, HydrationLayout>();

/** Returns the {@link HydrationLayout} of `compiled`, computing it on first use. */
export function getHydrationLayout(compiled: CompiledTemplate): HydrationLayout {
	let layout = HYDRATION_LAYOUTS.get(compiled);

	if (!layout) {
		layout = createHydrationLayout(compiled);
		HYDRATION_LAYOUTS.set(compiled, layout);
	}

	return layout;
}

function createHydrationLayout(compiled: CompiledTemplate): HydrationLayout {
	const blueprint = compiled.blueprint.content;
	const childParts = compiled.parts.filter((part): part is ChildTemplatePart => part.type === 'child');
	const partsByParent = new Map<string, ChildTemplatePart[]>();

	for (const part of childParts) {
		const parentKey = getPathKey(part.startPath.slice(0, -1));
		const partsForParent = partsByParent.get(parentKey) ?? [];
		partsForParent.push(part);
		partsByParent.set(parentKey, partsForParent);
	}

	const groups: HydrationParentGroup[] = [];
	const hydrationOrder: ChildTemplatePart[] = [];

	for (const [parentKey, partsForParent] of [...partsByParent].sort(([left], [right]) => left.localeCompare(right))) {
		const parentPath = parentKey === '' ? [] : parentKey.split('.').map((segment) => Number(segment));
		const parentNode = getNodeAtPath(blueprint, parentPath);

		if (!parentNode) {
			continue;
		}

		const partByStartIndex = new Map(
			partsForParent.map((part) => [part.startPath[part.startPath.length - 1] ?? -1, part]),
		);
		const slots: HydrationSlot[] = [];
		let staticNodesBefore = 0;

		for (let blueprintIndex = 0; blueprintIndex < parentNode.childNodes.length; blueprintIndex += 1) {
			const part = partByStartIndex.get(blueprintIndex);

			if (!part) {
				staticNodesBefore += getHydratedNodeContribution(parentNode.childNodes[blueprintIndex]);
				continue;
			}

			slots.push({ part, blueprintStartIndex: blueprintIndex, staticNodesBefore });
			staticNodesBefore = 0;
			blueprintIndex += 1;
		}

		const onlyChild = parentPath.length > 0 && slots.length === 1 && parentNode.childNodes.length === 2;
		groups.push({
			parentPath,
			onlyChild,
			owned: onlyChild && canSlotsUseParentBounds(parentNode),
			slots,
		});

		for (let index = slots.length - 1; index >= 0; index -= 1) {
			hydrationOrder.push(slots[index]!.part);
		}
	}

	return {
		elementParts: compiled.parts.filter((part) => part.type !== 'child'),
		groups,
		hydrationOrder,
	};
}

/**
 * Computes the DOM slice that each child binding should own after SSR.
 *
 * The blueprint still includes synthetic comment markers that do not exist in
 * final HTML, so hydration has to translate blueprint indexes into the actual
 * runtime node indexes produced by the resolved child values.
 *
 * @remarks A slot whose value can differ from the server's snapshot takes its extent from the DOM: a slot that is
 * its element's only content owns every node of that element, and a slot at a range comment owns what the
 * server's range comments enclose. Any other slot is measured by {@link measureHydratedNodes}, which counts the
 * range comments of a list's reactive items.
 */
export function collectHydratedChildRanges(
	layout: HydrationLayout,
	values: readonly unknown[],
	resolveParentNode: (path: readonly number[]) => Node | undefined,
): Map<number, HydratedChildRange> {
	const ranges = new Map<number, HydratedChildRange>();

	for (const { onlyChild, owned, parentPath, slots } of layout.groups) {
		const hostNodes = resolveParentNode(parentPath)?.childNodes ?? [];

		if (onlyChild) {
			const end = findReactiveRangeEnd(hostNodes, 0);
			const commented = end !== -1 && end === hostNodes.length - 1;
			ranges.set(slots[0]!.part.index, {
				actualStartIndex: commented ? 1 : 0,
				blueprintStartIndex: 0,
				nodeCount: commented ? hostNodes.length - 2 : hostNodes.length,
				parentPath,
				commented,
				owned,
			});
			continue;
		}

		let actualIndex = 0;

		for (const { blueprintStartIndex, part, staticNodesBefore } of slots) {
			actualIndex += staticNodesBefore;
			const value = values[part.index];
			const end = canOwnReactiveRange(unwrapKeyedValue(value))
				? findReactiveRangeEnd(hostNodes, actualIndex)
				: -1;
			const commented = end !== -1;
			const nodeCount = commented ? end - actualIndex - 1 : measureHydratedNodes(value, hostNodes, actualIndex);
			ranges.set(part.index, {
				actualStartIndex: commented ? actualIndex + 1 : actualIndex,
				blueprintStartIndex,
				nodeCount,
				parentPath,
				commented,
			});
			actualIndex += commented ? nodeCount + 2 : nodeCount;
		}
	}

	return ranges;
}

/**
 * Index of the comment that closes the reactive range opened at `nodes[startIndex]`, or `-1` when that node opens
 * none.
 *
 * @remarks Counts nested ranges, so a range inside it, such as a reactive item of a reactive list, does not close it
 * early.
 */
function findReactiveRangeEnd(nodes: ArrayLike<Node>, startIndex: number): number {
	if (!isRangeComment(nodes[startIndex], REACTIVE_RANGE_START)) {
		return -1;
	}

	let depth = 0;

	for (let index = startIndex + 1; index < nodes.length; index += 1) {
		const node = nodes[index];

		if (isRangeComment(node, REACTIVE_RANGE_START)) {
			depth += 1;
		} else if (isRangeComment(node, REACTIVE_RANGE_END)) {
			if (depth === 0) {
				return index;
			}

			depth -= 1;
		}
	}

	return -1;
}

/**
 * Whether a range comment where `value` starts can be the value's own.
 *
 * @remarks A static value can own one, when the server rendered a reactive source in its place. One that renders
 * nothing cannot: the comment belongs to a later sibling. A list has no range of its own, only its items do.
 */
function canOwnReactiveRange(value: unknown): boolean {
	return isReactiveChildSource(value) || (!isListRenderable(value) && !rendersNothing(value));
}

function rendersNothing(value: unknown): boolean {
	return !isReactiveChildSource(value) && (value === '' || isEmptyChild(resolveHydratedRangeValue(value)));
}

function isRangeComment(node: Node | undefined, data: string): node is Comment {
	return node?.nodeType === 8 && (node as Comment).data === data;
}

/**
 * Counts the nodes `value` spans in hydrated DOM from `nodes[startIndex]`, range comments included.
 *
 * @remarks A value at a range comment spans to the closing comment, whatever its snapshot holds, and a list spans
 * the sum of its children. Anything else is measured from its value, as
 * {@link countHydratedRangeNodes} does.
 */
function measureHydratedNodes(value: unknown, nodes: ArrayLike<Node>, startIndex: number): number {
	const unwrapped = unwrapKeyedValue(value);

	if (isListRenderable(unwrapped)) {
		let total = 0;

		for (const child of materializeIterableChildren(unwrapped)) {
			total += measureHydratedNodes(child, nodes, startIndex + total);
		}

		return total;
	}

	const end = canOwnReactiveRange(unwrapped) ? findReactiveRangeEnd(nodes, startIndex) : -1;
	return end === -1 ? countHydratedRangeNodes(unwrapped) : end - startIndex + 1;
}

/**
 * Splits merged text nodes around a hydrated child binding when the browser has
 * collapsed adjacent static and dynamic text into a single text node.
 */
export function isolateHydratedTextRange(
	parentNode: Node,
	blueprint: DocumentFragment,
	hydratedRange: HydratedChildRange,
	value: unknown,
): void {
	const resolvedValue = resolveHydratedRangeValue(value);

	if (!canRenderAsTextNode(resolvedValue) || hydratedRange.nodeCount !== 1) {
		return;
	}

	if (parentNode.childNodes[hydratedRange.actualStartIndex] instanceof Text) {
		return;
	}

	const blueprintParentNode = getNodeAtPath(blueprint, hydratedRange.parentPath);

	if (!blueprintParentNode) {
		return;
	}

	const prefixNode = blueprintParentNode.childNodes[hydratedRange.blueprintStartIndex - 1];
	const suffixNode = blueprintParentNode.childNodes[hydratedRange.blueprintStartIndex + 2];
	const prefix = prefixNode instanceof Text ? prefixNode.data : '';
	const suffix = suffixNode instanceof Text ? suffixNode.data : '';
	let candidateNode = parentNode.childNodes[hydratedRange.actualStartIndex];

	if (!(candidateNode instanceof Text) && hydratedRange.actualStartIndex > 0) {
		candidateNode = parentNode.childNodes[hydratedRange.actualStartIndex - 1];
	}

	if (!(candidateNode instanceof Text)) {
		return;
	}

	let dynamicNode = candidateNode;

	if (prefix && dynamicNode.data.startsWith(prefix)) {
		dynamicNode = dynamicNode.splitText(prefix.length);
	}

	if (suffix && dynamicNode.data.endsWith(suffix)) {
		dynamicNode.splitText(dynamicNode.data.length - suffix.length);
	}
}

/**
 * Gives every text child of the template's shared parents a text node of its own, before their ranges are measured.
 *
 * @remarks See {@link separateMergedText}. A slot that is its element's only content is walked only when it holds a
 * list: any other value owns all the nodes of that element.
 */
export function separateTemplateText(
	layout: HydrationLayout,
	values: readonly unknown[],
	resolveParentNode: (path: readonly number[]) => Node | undefined,
): void {
	for (const { parentPath, slots } of layout.groups) {
		if (slots.length === 1 && !isListRenderable(unwrapKeyedValue(values[slots[0]!.part.index]))) continue;

		const parentNode = resolveParentNode(parentPath);
		if (!(parentNode instanceof Element)) continue;

		separateMergedText(
			parentNode,
			Array.from(parentNode.childNodes),
			slots.map(({ part, staticNodesBefore }) => ({ staticNodesBefore, value: values[part.index] })),
		);
	}
}

/**
 * Splits the text nodes that hold several adjacent text children, so the DOM has one node per text child.
 *
 * @param nodes The server nodes of `slots`, in order.
 *
 * @remarks The serializer writes text children without separators, so the browser parses a run of them into one text
 * node, and an empty one into none. Every later step counts one node per text child, so a merged run would shift the
 * position of all that follows it. A run can cross lists and empty children. It is split only when the server's text
 * is exactly the run's text; any other text is left to reconciliation.
 *
 * A reactive range the server rendered where the client has nothing is removed first, see {@link ownsLeftoverRange}.
 */
export function separateMergedText(
	parent: Node,
	nodes: ChildNode[],
	slots: readonly { staticNodesBefore: number; value: unknown }[],
): void {
	const leaves = slots.flatMap(({ staticNodesBefore, value }) =>
		listLeaves(value).map((leaf, index) => ({
			staticNodesBefore: index === 0 ? staticNodesBefore : 0,
			value: leaf,
		})),
	);
	let nodeIndex = 0;
	let run: string[] = [];

	const endRun = (): void => {
		if (run.length === 0) return;

		const text = run.join('');
		const node = nodes[nodeIndex];
		const isMerged = text !== '' && node instanceof Text && node.data === text;

		if (text === '') {
			for (let count = 0; count < run.length; count += 1) parent.insertBefore(new Text(''), node ?? null);
		} else if (isMerged) {
			let rest = node;
			for (const part of run.slice(0, -1)) rest = rest.splitText(part.length);
			nodeIndex += 1;
		} else {
			nodeIndex += run.length;
		}

		run = [];
	};

	const visit = (value: unknown): void => {
		const unwrapped = unwrapKeyedValue(value);

		if (isReactiveChildSource(unwrapped) || (run.length === 0 && canOwnReactiveRange(unwrapped))) {
			const hasRunNode = run.some((text) => text !== '');
			const end = findReactiveRangeEnd(nodes, hasRunNode ? nodeIndex + 1 : nodeIndex);

			if (end !== -1) {
				endRun();
				nodeIndex = end + 1;
				return;
			}
		}

		const resolved = resolveHydratedRangeValue(unwrapped);

		if (isEmptyChild(resolved)) return;

		if (isIterableRenderable(resolved)) {
			for (const child of materializeIterableChildren(resolved)) visit(child);
		} else if (canRenderAsTextNode(resolved)) {
			run.push(String(resolved));
		} else {
			endRun();
			nodeIndex += countHydratedRangeNodes(resolved);
		}
	};

	const removeLeftoverRange = (leafIndex: number): void => {
		const start = run.some((text) => text !== '') ? nodeIndex + 1 : nodeIndex;
		const end = findReactiveRangeEnd(nodes, start);
		if (end === -1) return;

		const following = leaves.slice(leafIndex + 1).map((leaf) => leaf.value);
		if (!ownsLeftoverRange(nodes, start, end, following)) return;

		endRun();
		for (const node of nodes.splice(nodeIndex, end - start + 1)) node.remove();
	};

	leaves.forEach(({ staticNodesBefore, value }, leafIndex) => {
		if (staticNodesBefore > 0) endRun();
		nodeIndex += staticNodesBefore;
		if (rendersNothing(value)) removeLeftoverRange(leafIndex);
		visit(value);
	});

	endRun();
}

/** The values of `value` that are not lists, in order; a list that is empty counts as one that renders nothing. */
function listLeaves(value: unknown): unknown[] {
	const unwrapped = unwrapKeyedValue(value);
	if (!isListRenderable(unwrapped)) return [unwrapped];

	const leaves = materializeIterableChildren(unwrapped).flatMap(listLeaves);
	return leaves.length === 0 ? [null] : leaves;
}

/**
 * Whether the range at `nodes[start]` was rendered for a value that is empty on the client, as in
 * `{condition && signal}` when only the server's condition held.
 *
 * @param following The values after the empty one.
 *
 * @remarks The range usually belongs to the next reactive value. It is a leftover when the server rendered more
 * ranges than there are reactive values to own them, unless the next value is a static one that shows the same
 * content, which the server had as a reactive source.
 */
function ownsLeftoverRange(nodes: readonly Node[], start: number, end: number, following: unknown[]): boolean {
	let ranges = 0;

	for (let index = start; index < nodes.length; index += 1) {
		const rangeEnd = findReactiveRangeEnd(nodes, index);
		if (rangeEnd === -1) continue;
		ranges += 1;
		index = rangeEnd;
	}

	if (ranges <= following.filter(isReactiveChildSource).length) return false;

	const next = following.find((value) => !rendersNothing(value));
	return isReactiveChildSource(next) || !showsSameContent(next, nodes.slice(start + 1, end));
}

function showsSameContent(value: unknown, nodes: readonly Node[]): boolean {
	const [node] = nodes;
	if (nodes.length !== 1) return false;
	if (node instanceof Text) return canRenderAsTextNode(value) && String(value) === node.data;
	return isTemplateResultLike(value) && node instanceof Element && value.rootLocalName === node.localName;
}

/**
 * The server nodes of the list child that starts at `nodes[startIndex]`, and how many entries of `nodes` it spans.
 *
 * @remarks A child's range comments count toward the span but not the returned nodes, and are removed from
 * the DOM: the child's range record brings its own boundary markers.
 */
export function takeHydratedChildNodes<Item extends Node>(
	value: unknown,
	nodes: readonly Item[],
	startIndex: number,
): { nodes: Item[]; span: number } {
	const span = measureHydratedNodes(value, nodes, startIndex);
	const start = nodes[startIndex];
	const end = nodes[startIndex + span - 1];

	if (
		span < 2 ||
		!isRangeComment(start, REACTIVE_RANGE_START) ||
		!isRangeComment(end, REACTIVE_RANGE_END) ||
		isListRenderable(unwrapKeyedValue(value))
	) {
		return { nodes: nodes.slice(startIndex, startIndex + span), span };
	}

	start.remove();
	end.remove();
	return { nodes: nodes.slice(startIndex + 1, startIndex + span - 1), span };
}

/**
 * Counts the DOM nodes `value` produces when mounted, for hydration slice planning.
 *
 * This is a pure structural measurement: it never builds the subtree it measures.
 * Node count is a static property of the value's shape, so each variant is counted
 * from metadata that is already cached (template blueprints) or trivially derived.
 *
 * Reactive sources are resolved to their current snapshot. That snapshot can differ from the one the server
 * rendered, and the server may have wrapped it in range comments, so hydration sizes a reactive child from the DOM
 * instead (see {@link collectHydratedChildRanges}); this count serves values the server rendered the same way.
 */
export function countHydratedRangeNodes(value: unknown): number {
	const resolvedValue = resolveReactiveSnapshot(unwrapKeyedValue(value));

	if (isEmptyChild(resolvedValue)) {
		return 0;
	}

	if (isTemplateResultLike(resolvedValue)) {
		return getCompiledTemplate(resolvedValue).blueprint.content.childNodes.length;
	}

	if (resolvedValue instanceof Node) {
		return isEmptyTextNode(resolvedValue) ? 0 : 1;
	}

	// Markup stand-ins carry arbitrary HTML, so their node count is only knowable by
	// parsing. This stays cheap: no template instances, listeners, or subscriptions.
	if (isJsxNodeLike(resolvedValue)) {
		return createNodesFromJsxNodeLike(resolvedValue).length;
	}

	if (isIterableRenderable(resolvedValue)) {
		let total = 0;

		for (const child of materializeIterableChildren(resolvedValue)) {
			total += countHydratedRangeNodes(child);
		}

		return total;
	}

	return 1;
}

/**
 * @remarks An empty text node serializes to no markup, so the server's DOM has no node for it; hydration
 * inserts it instead of matching it.
 */
export function isEmptyTextNode(value: unknown): boolean {
	return value instanceof Text && value.data === '';
}

function getHydratedNodeContribution(node: Node | undefined): number {
	if (
		node instanceof Comment &&
		(node.data.startsWith(CHILD_BINDING_START_PREFIX) || node.data.startsWith(CHILD_BINDING_END_PREFIX))
	) {
		return 0;
	}

	return node ? 1 : 0;
}

function resolveHydratedRangeValue(value: unknown): unknown {
	const resolved = unwrapKeyedValue(resolveReactiveSnapshot(unwrapKeyedValue(value)));
	return isSkippedFunction(resolved, 'a child') ? undefined : resolved;
}
