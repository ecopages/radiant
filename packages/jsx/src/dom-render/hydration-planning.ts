import type { JsxNodeLike, TemplateResultLike } from '../types/index.ts';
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
import { takesChildrenValue } from '../factory/jsx-factory.ts';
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
	/**
	 * Static nodes between the previous slot, or the parent's start, and this slot in server HTML.
	 *
	 * @remarks In a custom element also the nodes it added there.
	 */
	staticNodesBefore: number;
	/** Those nodes, when all are the template's own. See {@link StaticNodeTexts}. */
	staticTextsBefore?: StaticNodeTexts;
};

/**
 * One entry per static template node: the text of a text node, or `undefined` for any other node.
 *
 * @remarks The browser parses a static text and the slot text beside it into one server node, so splitting that node
 * needs the static text.
 */
type StaticNodeTexts = readonly (string | undefined)[];

/** The slots that share one parent element of a template. */
type HydrationParentGroup = {
	parentPath: number[];
	/** True when the group's single slot is the element's only content, so the element bounds its range. */
	onlyChild: boolean;
	/** True when an only-child slot can use the element as its range, by {@link canSlotsUseParentBounds}. */
	owned: boolean;
	slots: readonly HydrationSlot[];
	/** True when the element's children are all slots, with no static node of the template between or around them. */
	onlySlots: boolean;
	/** Static template nodes after the last slot. */
	staticTextsAfter: StaticNodeTexts;
};

/** Attribute and text-content parts that resolve to one host element during hydration. */
export type HydrationElementGroup = {
	path: number[];
	parts: TemplatePart[];
};

/**
 * What hydration needs to know about a template shape that does not depend on its values.
 *
 * @remarks Computed once per compiled template and reused for every instance, so hydrating a long list of rows
 * pays for grouping, path keys and ordering once rather than once per row.
 */
export type HydrationLayout = {
	/** Attribute and text-content parts grouped by their host element. */
	elementGroups: readonly HydrationElementGroup[];
	groups: readonly HydrationParentGroup[];
	/**
	 * Child parts in the order they hydrate: parents by path key, and within a parent the last slot first.
	 *
	 * @remarks An empty child shares the following child's DOM index, and hydrating a slot inserts boundary markers
	 * after the nodes of the slots before it, so recovering later slots first keeps earlier indexes valid.
	 */
	hydrationOrder: readonly ChildTemplatePart[];
	/**
	 * True when {@link lineUpAuthoredChildren} found the slots in the element: nodes that belong to none stay as they
	 * are.
	 */
	linedUp?: boolean;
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
		let staticTexts: (string | undefined)[] = [];

		for (let blueprintIndex = 0; blueprintIndex < parentNode.childNodes.length; blueprintIndex += 1) {
			const part = partByStartIndex.get(blueprintIndex);

			if (!part) {
				const node = parentNode.childNodes[blueprintIndex]!;
				if (getHydratedNodeContribution(node) > 0) {
					staticTexts.push(node instanceof Text ? node.data : undefined);
				}
				continue;
			}

			slots.push({
				part,
				blueprintStartIndex: blueprintIndex,
				staticNodesBefore: staticTexts.length,
				staticTextsBefore: staticTexts,
			});
			staticTexts = [];
			blueprintIndex += 1;
		}

		const onlyChild = parentPath.length > 0 && slots.length === 1 && parentNode.childNodes.length === 2;
		groups.push({
			parentPath,
			onlyChild,
			owned: onlyChild && canSlotsUseParentBounds(parentNode),
			slots,
			onlySlots: staticTexts.length === 0 && slots.every((slot) => slot.staticNodesBefore === 0),
			staticTextsAfter: staticTexts,
		});

		for (let index = slots.length - 1; index >= 0; index -= 1) {
			hydrationOrder.push(slots[index]!.part);
		}
	}

	return {
		elementGroups: buildElementGroups(compiled.parts),
		groups,
		hydrationOrder,
	};
}

function buildElementGroups(parts: readonly TemplatePart[]): HydrationElementGroup[] {
	const groupsByPath = new Map<string, HydrationElementGroup>();

	for (const part of parts) {
		if (part.type === 'child') continue;

		const key = getPathKey(part.path);
		let group = groupsByPath.get(key);

		if (!group) {
			group = { path: part.path, parts: [] };
			groupsByPath.set(key, group);
		}

		group.parts.push(part);
	}

	return [...groupsByPath.values()];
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

		measureSlots(slots, values, hostNodes, parentPath, ranges);
	}

	return ranges;
}

function measureSlots(
	slots: readonly HydrationSlot[],
	values: readonly unknown[],
	hostNodes: ArrayLike<Node>,
	parentPath: number[],
	ranges: Map<number, HydratedChildRange>,
): void {
	let actualIndex = 0;

	for (const { blueprintStartIndex, part, staticNodesBefore } of slots) {
		if (hostNodes.length === 0) {
			ranges.set(part.index, {
				actualStartIndex: 0,
				blueprintStartIndex,
				nodeCount: 0,
				parentPath,
				commented: false,
			});
			continue;
		}

		actualIndex += staticNodesBefore;
		const value = values[part.index];
		const end = canOwnReactiveRange(unwrapKeyedValue(value)) ? findReactiveRangeEnd(hostNodes, actualIndex) : -1;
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
 * list: any other value owns all the nodes of that element. An element whose nodes cannot be lined up with its
 * children is emptied, so each slot renders the client's value and the element itself stays.
 *
 * @returns `false` when such an element also holds static nodes of the template: emptying it would drop them, so the
 * caller renders the template anew.
 */
export function separateTemplateText(
	layout: HydrationLayout,
	values: readonly unknown[],
	resolveParentNode: (path: readonly number[]) => Node | undefined,
): boolean {
	for (const { onlySlots, parentPath, slots, staticTextsAfter } of layout.groups) {
		if (slots.length === 1 && !isListRenderable(unwrapKeyedValue(values[slots[0]!.part.index]))) continue;

		const parentNode = resolveParentNode(parentPath);
		if (!(parentNode instanceof Element)) continue;

		const nodes = Array.from(parentNode.childNodes);
		const slotValues = slots.map(({ part, staticNodesBefore, staticTextsBefore }) => ({
			staticNodesBefore,
			staticTextsBefore,
			value: values[part.index],
		}));

		if (layout.linedUp) {
			planTextSplits(parentNode, nodes, slotValues, true).split();
			continue;
		}

		const isReady = separateMergedText(parentNode, nodes, slotValues, onlySlots, staticTextsAfter);

		if (!isReady) {
			if (!onlySlots) return false;
			parentNode.replaceChildren();
		}
	}

	return true;
}

/** A slot as {@link separateMergedText} walks it. */
type SplitSlot = Pick<HydrationSlot, 'staticNodesBefore' | 'staticTextsBefore'> & { value: unknown };

/**
 * Splits the text nodes that hold several adjacent text children, so the DOM has one node per text child.
 *
 * @param nodes The server nodes of `slots`, in order.
 *
 * @remarks The serializer writes text children without separators, so the browser parses a run of them into one text
 * node, and an empty one into none. Every later step counts one node per text child, so a merged run would shift the
 * position of all that follows it. A run can cross lists and empty children.
 *
 * With `onlySlots`, a merged node holds nothing but the run, so it takes the client's text before the split. Beside
 * static text of the template it is split only when the server's text is exactly the run's.
 *
 * Each child corrects its own nodes when they are not what its value renders. That only works while every child finds
 * its nodes, so nodes that do not add up to the children are lined up with them first, see {@link alignServerNodes}.
 *
 * The server writes no range comments around a reactive child that is all its element holds, so none is missing there.
 *
 * @returns `false` when the nodes do not add up and cannot be lined up, or when a child is a script and the caller left
 * the scripts out of `nodes`. They are left as they were.
 */
export function separateMergedText(
	parent: Node,
	nodes: readonly ChildNode[],
	slots: readonly SplitSlot[],
	onlySlots: boolean,
	staticTextsAfter: StaticNodeTexts = [],
): boolean {
	const values = slots.map((slot) => slot.value);
	const hidesScripts = nodes.length !== parent.childNodes.length;
	if (hidesScripts && listExpectedChildren(values).some(isScript)) return false;

	const plan = planTextSplits(parent, nodes, slots, onlySlots, staticTextsAfter);
	const addsUp = plan.nodeCount === nodes.length;

	if (!onlySlots) {
		if (addsUp && plan.isInPlace) {
			plan.split();
			return true;
		}

		return false;
	}

	if (addsUp && plan.isInPlace) {
		plan.split();
		return true;
	}

	const children = listExpectedChildren(values);

	const hasRanges = nodes.some((node) => isRangeComment(node, REACTIVE_RANGE_START));

	if (addsUp && !hasRanges && children.length === 1 && isReactiveValue(children[0]!)) {
		plan.split();
		return true;
	}

	if (!children.every(canAlign)) return false;

	planTextSplits(parent, alignServerNodes(parent, nodes, children), slots, onlySlots).split();
	return true;
}

/**
 * Counts the server nodes that `slots` span, and prepares the split of the merged ones among them.
 *
 * @returns `isInPlace` is `false` when a reactive range is missing where a child has one or starts where a child has
 * none, or when a text has no text node. The count alone can add up by chance then.
 */
function planTextSplits(
	parent: Node,
	nodes: readonly ChildNode[],
	slots: readonly SplitSlot[],
	onlySlots: boolean,
	staticTextsAfter: StaticNodeTexts = [],
): { isInPlace: boolean; nodeCount: number; split: () => void } {
	let isInPlace = true;
	let nodeIndex = 0;
	let run: string[] = [];
	let runHasSlotText = false;
	const splits: (() => void)[] = [];

	const endRun = (): void => {
		if (run.length === 0) return;

		const text = run.join('');
		const node = nodes[nodeIndex];
		const isMerged =
			node instanceof Text && (node.data === text || (onlySlots && !(nodes[nodeIndex + 1] instanceof Text)));

		if (text === '' || isMerged) {
			const parts = run;
			splits.push(() => splitText(parent, node, parts));
		}

		if (text !== '') {
			if (!(node instanceof Text)) isInPlace = false;
			nodeIndex += isMerged ? 1 : run.length;
		}

		run = [];
		runHasSlotText = false;
	};

	const visitStatic = (texts: StaticNodeTexts): void => {
		for (const text of texts) {
			if (text === undefined) {
				endRun();
				nodeIndex += 1;
			} else {
				run.push(text);
			}
		}
	};

	const visit = (value: unknown): void => {
		const unwrapped = unwrapKeyedValue(value);

		if (isReactiveChildSource(unwrapped) || (!runHasSlotText && canOwnReactiveRange(unwrapped))) {
			const hasRunNode = run.some((text) => text !== '');
			const end = findReactiveRangeEnd(nodes, hasRunNode ? nodeIndex + 1 : nodeIndex);

			if (end !== -1) {
				endRun();
				nodeIndex = end + 1;
				return;
			}

			if (isReactiveChildSource(unwrapped)) isInPlace = false;
		}

		const resolved = resolveHydratedRangeValue(unwrapped);

		if (isEmptyChild(resolved)) return;

		if (isIterableRenderable(resolved)) {
			for (const child of materializeIterableChildren(resolved)) visit(child);
		} else if (canRenderAsTextNode(resolved)) {
			run.push(String(resolved));
			runHasSlotText = true;
		} else {
			endRun();
			if (isRangeComment(nodes[nodeIndex], REACTIVE_RANGE_START)) isInPlace = false;
			nodeIndex += countHydratedRangeNodes(resolved);
		}
	};

	for (const { staticNodesBefore, staticTextsBefore, value } of slots) {
		if (staticTextsBefore) {
			visitStatic(staticTextsBefore);
		} else if (staticNodesBefore > 0) {
			endRun();
			nodeIndex += staticNodesBefore;
		}

		visit(value);
	}

	visitStatic(staticTextsAfter);
	endRun();

	return {
		isInPlace,
		nodeCount: nodeIndex,
		split: () => {
			for (const split of splits) split();
		},
	};
}

/** Gives each of `parts` a text node: from `node`, which holds them all, or before it when they are all empty. */
function splitText(parent: Node, node: ChildNode | undefined, parts: readonly string[]): void {
	const text = parts.join('');

	if (text === '') {
		for (let count = 0; count < parts.length; count += 1) parent.insertBefore(new Text(''), node ?? null);
		return;
	}

	let rest = node as Text;
	if (rest.data !== text) rest.data = text;
	for (const part of parts.slice(0, -1)) rest = rest.splitText(part.length);
}

/**
 * Children that share one server node or range: a run of texts, or one value of any other kind.
 *
 * @remarks `first` and `last` are the indexes of the slots it starts and ends in.
 */
type ExpectedChild = { first: number; last: number } & ({ text: string } | { value: unknown });

function isReactiveValue(child: ExpectedChild): boolean {
	return 'value' in child && isReactiveChildSource(child.value);
}

/**
 * Whether `child` can be rendered over a stand-in: a text, a reactive source or an element template.
 *
 * @remarks Raw markup, a DOM node and a template that is not one element span nodes that cannot be told from their
 * siblings'.
 */
function canAlign(child: ExpectedChild): boolean {
	if ('text' in child || isReactiveValue(child)) return true;
	return isTemplateResultLike(child.value) && child.value.rootLocalName !== undefined;
}

function isScript(child: ExpectedChild): boolean {
	return 'value' in child && isTemplateResultLike(child.value) && child.value.rootLocalName === 'script';
}

/**
 * Makes `nodes` add up to `children`: removes the ones no child matches, and puts a stand-in where a child has none.
 *
 * @returns The nodes that are left, stand-ins included.
 *
 * @remarks Runs only where the server rendered something else. The longest common sequence keeps as many server
 * nodes as possible, so an element that is still there keeps its focus and state when a sibling before it came or
 * went. A stand-in is a node the child then replaces as it would any other mismatched node.
 */
function alignServerNodes(parent: Node, nodes: readonly ChildNode[], children: readonly ExpectedChild[]): ChildNode[] {
	const units = groupServerNodes(nodes);
	const matches = matchInOrder(children, units);
	const aligned: ChildNode[] = [];
	let unitIndex = 0;

	const dropUntil = (end: number): void => {
		for (; unitIndex < end; unitIndex += 1) for (const node of units[unitIndex]!) node.remove();
	};

	children.forEach((child, index) => {
		const match = matches[index]!;

		if (match !== -1) {
			dropUntil(match);
			aligned.push(...units[match]!);
			unitIndex = match + 1;
			return;
		}

		const standIns = createStandIns(child);
		for (const node of standIns) parent.insertBefore(node, units[unitIndex]?.[0] ?? null);
		aligned.push(...standIns);
	});

	dropUntil(units.length);
	return aligned;
}

/** @param hasRanges Whether the server marked the range of a reactive child. Without, its value is listed instead. */
function listExpectedChildren(values: readonly unknown[], hasRanges = true): ExpectedChild[] {
	const children: ExpectedChild[] = [];
	let slot = 0;

	const visit = (value: unknown): void => {
		const unwrapped = hasRanges ? unwrapKeyedValue(value) : resolveHydratedRangeValue(value);

		if (isReactiveChildSource(unwrapped)) {
			children.push({ first: slot, last: slot, value: unwrapped });
			return;
		}

		if (rendersNothing(unwrapped)) return;

		if (isListRenderable(unwrapped)) {
			for (const child of materializeIterableChildren(unwrapped)) visit(child);
			return;
		}

		const previous = children.at(-1);
		if (!canRenderAsTextNode(unwrapped)) children.push({ first: slot, last: slot, value: unwrapped });
		else if (previous && 'text' in previous) {
			previous.text += String(unwrapped);
			previous.last = slot;
		} else children.push({ first: slot, last: slot, text: String(unwrapped) });
	};

	for (; slot < values.length; slot += 1) visit(values[slot]);
	return children;
}

/**
 * The layout of a custom element's authored children in `host`, which can have added nodes before its parent
 * hydrates.
 *
 * @returns `undefined` when `host` cannot be the server's rendering of the children, or when it is not certain which
 * nodes are theirs.
 *
 * @remarks Nothing marks the nodes an element added. A node that is left over is taken for the element's own when the
 * children fit the other nodes in one way only, see {@link matchOnlyWay}, and no slot beside it can hold more on the
 * server, see {@link canVary}.
 *
 * The server writes no range comments in a nested custom element, so without them a signal is matched by its value.
 */
export function lineUpAuthoredChildren(template: TemplateResultLike, host: Element): HydrationLayout | undefined {
	const layout = getHydrationLayout(getCompiledTemplate(template));
	const [group] = layout.groups;
	if (!group) return host.children.length === 0 || takesChildrenValue(host.localName) ? layout : undefined;
	if (layout.groups.length > 1 || group.parentPath.length > 1) return undefined;

	const values = group.slots.map(({ part }) => unwrapKeyedValue(template.values[part.index]));
	if (group.onlyChild && host.children.length === 0 && !isTemplateResultLike(values[0])) return layout;

	const slots = placeSlots(group.slots, values, groupServerNodes(Array.from(host.childNodes)));
	return slots && { ...layout, groups: [{ ...group, onlyChild: false, slots }], linedUp: true };
}

/** Finds the nodes of `slots` among `units`, and counts the ones before each slot that no child matches. */
function placeSlots(
	slots: readonly HydrationSlot[],
	values: readonly unknown[],
	units: readonly ChildNode[][],
): HydrationSlot[] | undefined {
	const hasRanges = units.some((unit) => unit.length > 1);
	const children = listExpectedChildren(values, hasRanges);
	const matches = matchOnlyWay(children, units);
	if (!matches) return undefined;

	const placed = [...slots];
	let nextUnit = 0;
	let lastSlot = 0;

	for (const [index, { first, last }] of children.entries()) {
		const match = matches[index]!;
		const isInsideSlot = index > 0 && first === lastSlot;
		if (match > nextUnit && values.slice(lastSlot, first + 1).some(canVary)) return undefined;
		if (!isInsideSlot) {
			placed[first] = {
				...slots[first]!,
				staticNodesBefore: units.slice(nextUnit, match).flat().length,
				staticTextsBefore: undefined,
			};
		}

		nextUnit = match + 1;
		lastSlot = last;
	}

	return nextUnit < units.length && values.slice(lastSlot).some(canVary) ? undefined : placed;
}

/**
 * The unit of each child in order, or `undefined` when a child has none or the children fit in more than one way.
 *
 * @remarks Each child takes its first fit from the front, then its first fit from the back. Every other way lies
 * between the two, so it is the only one when they are equal.
 */
function matchOnlyWay(children: readonly ExpectedChild[], units: readonly ChildNode[][]): number[] | undefined {
	const matches: number[] = [];
	let unit = 0;

	for (const child of children) {
		while (unit < units.length && rateMatch(child, units[unit]!) === 0) unit += 1;
		matches.push(unit);
		unit += 1;
	}

	unit = units.length;

	for (let index = children.length - 1; index >= 0; index -= 1) {
		unit -= 1;
		while (unit >= 0 && rateMatch(children[index]!, units[unit]!) === 0) unit -= 1;
		if (unit !== matches[index]) return undefined;
	}

	return matches;
}

/** Whether the server can have rendered more for `value`, because it is empty or a list. */
function canVary(value: unknown): boolean {
	const resolved = resolveHydratedRangeValue(value);
	return isListRenderable(resolved) || rendersNothing(resolved);
}

/** Splits `nodes` into reactive ranges, comments included, and single nodes. */
function groupServerNodes(nodes: readonly ChildNode[]): ChildNode[][] {
	const units: ChildNode[][] = [];

	for (let index = 0; index < nodes.length; index += units.at(-1)!.length) {
		const end = findReactiveRangeEnd(nodes, index);
		units.push(nodes.slice(index, end === -1 ? index + 1 : end + 1));
	}

	return units;
}

function createStandIns(child: ExpectedChild): ChildNode[] {
	if ('text' in child) return [new Text(child.text)];
	if (isReactiveChildSource(child.value)) return [new Comment(REACTIVE_RANGE_START), new Comment(REACTIVE_RANGE_END)];
	return Array.from({ length: countHydratedRangeNodes(child.value) }, () => new Comment());
}

/**
 * How well `unit` fits `child`: 2 for the node or range its value renders, 1 for a reactive range that holds the
 * element its value renders, and 0 for anything else.
 */
function rateMatch(child: ExpectedChild, unit: readonly ChildNode[]): number {
	if ('text' in child) return unit[0] instanceof Text ? 2 : 0;

	const { value } = child;
	const isRange = isRangeComment(unit[0], REACTIVE_RANGE_START);
	if (isReactiveChildSource(value)) return isRange ? 2 : 0;
	if (!isTemplateResultLike(value) || !value.rootLocalName) return 0;
	if (isRange) return isServerRenderingOf(value, unit.slice(1, -1)) ? 1 : 0;
	return isServerRenderingOf(value, unit) ? 2 : 0;
}

/** Above this many comparisons, only the children at either end are matched. */
const MAX_COMPARISONS = 250_000;

/** The unit each child matches, or `-1`, in ascending order and with the best ratings in total. */
function matchInOrder(children: readonly ExpectedChild[], units: readonly ChildNode[][]): number[] {
	const matches = new Array<number>(children.length).fill(-1);
	let start = 0;
	let childEnd = children.length;
	let unitEnd = units.length;

	while (start < childEnd && start < unitEnd && rateMatch(children[start]!, units[start]!) === 2) {
		matches[start] = start;
		start += 1;
	}

	while (childEnd > start && unitEnd > start && rateMatch(children[childEnd - 1]!, units[unitEnd - 1]!) === 2) {
		childEnd -= 1;
		unitEnd -= 1;
		matches[childEnd] = unitEnd;
	}

	const width = unitEnd - start + 1;
	if ((childEnd - start) * width > MAX_COMPARISONS) return matches;

	const best = new Uint32Array((childEnd - start + 1) * width);
	const at = (child: number, unit: number): number => (child - start) * width + unit - start;

	for (let child = childEnd - 1; child >= start; child -= 1) {
		for (let unit = unitEnd - 1; unit >= start; unit -= 1) {
			const rating = rateMatch(children[child]!, units[unit]!);
			const matched = rating === 0 ? 0 : best[at(child + 1, unit + 1)]! + rating;
			best[at(child, unit)] = Math.max(matched, best[at(child + 1, unit)]!, best[at(child, unit + 1)]!);
		}
	}

	for (let child = start, unit = start; child < childEnd && unit < unitEnd;) {
		const total = best[at(child, unit)]!;
		if (total === best[at(child + 1, unit)]!) child += 1;
		else if (total === best[at(child, unit + 1)]!) unit += 1;
		else matches[child++] = unit++;
	}

	return matches;
}

/**
 * Whether `nodes` can be the server's rendering of `template`: for an element template, one element of that name.
 *
 * @remarks Any other template is compared by the names of its static nodes. One with a slot between them is taken as
 * a match, since the number of nodes in that slot is not known here.
 */
export function isServerRenderingOf(template: TemplateResultLike, nodes: readonly Node[]): boolean {
	const { rootLocalName } = template;
	const [node] = nodes;

	if (rootLocalName) {
		return (
			nodes.length === 1 &&
			node instanceof Element &&
			node.localName.toLowerCase() === rootLocalName.toLowerCase()
		);
	}

	const staticNodes = Array.from(getCompiledTemplate(template).blueprint.content.childNodes);
	return staticNodes.some((node) => node instanceof Comment) || haveSameNames(staticNodes, nodes);
}

/** Whether each of `expected` has a node of the same name at its place in `nodes`. */
function haveSameNames(expected: readonly Node[], nodes: readonly Node[]): boolean {
	return expected.every((node, index) => nodes[index]?.nodeName.toLowerCase() === node.nodeName.toLowerCase());
}

/**
 * Whether `nodes` can be the server's rendering of raw markup or a DOM node: each node it holds has one of the same
 * name in its place.
 *
 * @remarks Their content is not compared. A script or a custom element may have changed the markup by the time the
 * page hydrates, and it keeps that change.
 */
export function isServerRenderingOfMarkup(markup: JsxNodeLike, nodes: readonly Node[]): boolean {
	return haveSameNames(createNodesFromJsxNodeLike(markup), nodes);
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
