import { createNodesFromJsxNodeLike } from './dom-operations.ts';
import { getNodeAtPath, getPathKey } from './path-utils.ts';
import { getCompiledTemplate } from './template-compiler.ts';
import {
	canRenderAsTextNode,
	isIterableRenderable,
	isJsxNodeLike,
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
	/**
	 * True when an only-child slot can use the element as its range, without boundary markers.
	 *
	 * @remarks Matches the client compiler: a custom element may manage its own children, and Radiant reads the
	 * markers inside a host, so slots in custom elements keep their markers.
	 */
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
	/** Whether some parent holds more than one slot, the only case where adjacent text can collapse. */
	hasSharedParent: boolean;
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

	for (const parentKey of [...partsByParent.keys()].sort((left, right) => left.localeCompare(right))) {
		const parentPath = parentKey === '' ? [] : parentKey.split('.').map((segment) => Number(segment));
		const parentNode = getNodeAtPath(blueprint, parentPath);
		const partsForParent = partsByParent.get(parentKey)!;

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
			owned:
				onlyChild &&
				parentNode instanceof Element &&
				!parentNode.localName.includes('-') &&
				!parentNode.hasAttribute('is'),
			slots,
		});

		for (let index = slots.length - 1; index >= 0; index -= 1) {
			hydrationOrder.push(slots[index]!.part);
		}
	}

	return {
		elementParts: compiled.parts.filter((part) => part.type !== 'child'),
		groups,
		hasSharedParent: groups.some((group) => group.slots.length > 1),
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
 * server's range comments enclose. Any other slot is measured from its value, which the server rendered the
 * same way.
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
			const end = isListValue(value) ? -1 : findReactiveRangeEnd(hostNodes, actualIndex);
			const commented = end !== -1;
			const nodeCount = commented ? end - actualIndex - 1 : countHydratedRangeNodes(value);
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
export function findReactiveRangeEnd(nodes: ArrayLike<Node>, startIndex: number): number {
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
export function measureHydratedNodes(value: unknown, nodes: ArrayLike<Node>, startIndex: number): number {
	const unwrapped = unwrapKeyedValue(value);

	if (isListValue(unwrapped)) {
		let total = 0;

		for (const child of materializeIterableChildren(unwrapped)) {
			total += measureHydratedNodes(child, nodes, startIndex + total);
		}

		return total;
	}

	const end = findReactiveRangeEnd(nodes, startIndex);
	return end === -1 ? countHydratedRangeNodes(unwrapped) : end - startIndex + 1;
}

/**
 * Whether `value` is a list, whose range comments, if any, belong to its children.
 *
 * @remarks Any other value at a range comment owns that range, even when it is not reactive on the client: the
 * server rendered a reactive value there, and the comments give its extent.
 */
function isListValue(value: unknown): value is Iterable<unknown> {
	const unwrapped = unwrapKeyedValue(value);
	return !isTemplateResultLike(unwrapped) && !isJsxNodeLike(unwrapped) && isIterableRenderable(unwrapped);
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
 * Splits SSR text nodes the browser collapsed across adjacent child bindings.
 *
 * @remarks
 * The SSR serializer emits each child value without separators, so a run of
 * adjacent text-like children serializes into a single text node. Hydration
 * planning assumes one node per text child, so every member of the run would
 * otherwise claim the whole merged node and scramble each other on update.
 * When the merged node's text is exactly the concatenation of the run's
 * serialized values, it is split once per member so each range owns its slice.
 * Runs may bridge empty children (`null`, `undefined`, booleans), which
 * contribute no nodes. Anything that does not match the expected
 * concatenation — merged static text, templates, markup nodes — is left for
 * {@link isolateHydratedTextRange} or the reconciliation fallback.
 */
export function isolateCollapsedAdjacentTextRuns(
	layout: HydrationLayout,
	values: readonly unknown[],
	ranges: ReadonlyMap<number, HydratedChildRange>,
	resolveParentNode: (path: readonly number[]) => Node | undefined,
): void {
	type RunEntry = { part: ChildTemplatePart; range: HydratedChildRange };

	for (const group of layout.groups) {
		if (group.slots.length < 2) {
			continue;
		}

		let run: RunEntry[] = [];

		const flushRun = (): void => {
			const parentNode = run.length > 1 ? resolveParentNode(group.parentPath) : undefined;

			if (parentNode instanceof Element) {
				splitCollapsedTextRun(parentNode, run, values);
			}

			run = [];
		};

		for (const { part } of group.slots) {
			const range = ranges.get(part.index);

			if (!range) {
				continue;
			}

			const nodeCount = range.nodeCount;
			const isSingleText = nodeCount === 1 && isTextRenderableValue(values[part.index]);
			const isEmpty = nodeCount === 0 && isEmptyRenderableValue(values[part.index]);

			if (!isSingleText && !isEmpty) {
				flushRun();
				continue;
			}

			const previous = run[run.length - 1];

			if (previous && range.actualStartIndex !== previous.range.actualStartIndex + previous.range.nodeCount) {
				flushRun();
			}

			run.push({ part, range });
		}

		flushRun();
	}
}

/**
 * Splits one collapsed text node so each member of the run owns exactly one node.
 *
 * @remarks Runs only when the candidate node's text equals the concatenation of
 * the run's serialized text values, which makes the split lossless by
 * construction; the resulting node positions match the planned ranges.
 */
function splitCollapsedTextRun(
	parentNode: Element,
	run: { part: ChildTemplatePart; range: HydratedChildRange }[],
	values: readonly unknown[],
): void {
	const textEntries = run.filter((entry) => entry.range.nodeCount === 1);
	const segments = textEntries.map((entry) => serializedChildText(values[entry.part.index]));

	if (segments.some((segment) => segment === null)) {
		return;
	}

	const first = textEntries[0];

	if (!first) {
		return;
	}

	const candidate = parentNode.childNodes[first.range.actualStartIndex];

	if (!(candidate instanceof Text) || candidate.data !== segments.join('')) {
		return;
	}

	let currentNode = candidate;

	for (let index = 1; index < textEntries.length; index += 1) {
		currentNode = currentNode.splitText((segments[index - 1] as string).length);
	}
}

function serializedChildText(value: unknown): string | null {
	const resolved = resolveHydratedRangeValue(value);
	return canRenderAsTextNode(resolved) ? String(resolved) : null;
}

function isTextRenderableValue(value: unknown): boolean {
	return canRenderAsTextNode(resolveHydratedRangeValue(value));
}

function isEmptyRenderableValue(value: unknown): boolean {
	return isEmptyChild(resolveHydratedRangeValue(value));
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
		isListValue(value)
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
 * Reactive sources are resolved to their current snapshot because the SSR serializer
 * resolves them too, so the counted shape matches the emitted HTML.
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
