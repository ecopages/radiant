import type { TemplateResultLike } from '../types/index.ts';
import {
	hasShiftedHydrationMarkers,
	planTemplateHydrationIndices,
	removeHydrationMarkers,
	resolveHydrationMarkerAttributeName,
} from '../hydration/hydration-bindings.ts';
import { createBoundaryMarker } from './dom-operations.ts';
import { hydrateMountedRangeContent } from './hydration-mounted-range.ts';
import {
	collectHydratedChildRanges,
	countHydratedRangeNodes,
	getHydrationLayout,
	isolateHydratedTextRange,
	separateTemplateText,
	type HydratedChildRange,
	type HydrationLayout,
} from './hydration-planning.ts';
import { disposeLiveTemplateParts } from './mounted-disposal.ts';
import { bracketNodes } from './range-records.ts';
import { getNodeAtPath, getPathKey } from './path-utils.ts';
import { createLiveAttributePart, getCompiledTemplate } from './template-compiler.ts';
import { updateTemplateInstance } from './template-instance.ts';
import { CHILD_BINDING_END_PREFIX, CHILD_BINDING_START_PREFIX } from './constants.ts';
import type { TemplateHydrationIndexPlan } from '../hydration/hydration-bindings.ts';
import type {
	ChildRange,
	ChildTemplatePart,
	DeferredPropertyBinding,
	LiveTemplatePart,
	TemplateInstance,
	TemplatePart,
} from './types.ts';

export type HydrateTemplateInstanceOptions = {
	/**
	 * First global SSR marker index owned by this template.
	 *
	 * Marker attributes are numbered across the whole document, so a nested template
	 * cannot derive its own names from local value indexes.
	 */
	bindingBaseIndex?: number;
	/**
	 * Root nodes this template already owns in the host DOM, in blueprint order.
	 *
	 * Supplying them resolves blueprint paths directly against those nodes, which
	 * stays O(1) per part when hydrating a long list. When omitted, the hydrator
	 * reads `target.childNodes` in blueprint order instead.
	 */
	hostRoots?: readonly Node[];
	/** Where the slots of a custom element's authored children are, see {@link lineUpAuthoredChildren}. */
	layout?: HydrationLayout;
	rootTarget?: HTMLElement;
};

/** Resolves a blueprint-relative path to the corresponding host node. */
type HostPathResolver = (path: readonly number[]) => Node | undefined;

/**
 * Reconstructs a live template instance around existing SSR DOM.
 *
 * Hydration succeeds only when the DOM shape still matches the compiled
 * blueprint closely enough to recover every dynamic part. Callers fall back to
 * a full client render when any required part cannot be recovered. Parts that
 * already subscribed before that failure are disposed here so they cannot leak
 * past the fallback render.
 */
export function hydrateTemplateInstance(
	template: TemplateResultLike,
	target: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
	options: HydrateTemplateInstanceOptions = {},
): TemplateInstance | undefined {
	const rootTarget = options.rootTarget ?? target;
	const hostRoots = options.hostRoots ?? collectHostChildNodes(target, countHydratedRangeNodes(template));
	const indexPlan = planTemplateHydrationIndices(template, options.bindingBaseIndex ?? 0);
	const resolveHostNode = createHostPathResolver(hostRoots);
	const compiledTemplate = getCompiledTemplate(template);
	const layout = options.layout ?? getHydrationLayout(compiledTemplate);

	if (!separateTemplateText(layout, template.values, resolveHostNode)) return undefined;

	const hydratedChildRanges = collectHydratedChildRanges(layout, template.values, resolveHostNode);
	const resolvePartNode = createHydratedPathResolver(
		compiledTemplate.blueprint.content,
		hostRoots,
		layout,
		hydratedChildRanges,
	);

	const parts = createHydratedLiveTemplateParts(
		compiledTemplate.blueprint.content,
		compiledTemplate.parts,
		layout,
		template.values,
		hydratedChildRanges,
		{
			indexPlan,
			resolveHostNode: resolvePartNode,
			rootTarget,
		},
	);

	if (parts.length !== compiledTemplate.parts.length) {
		disposeLiveTemplateParts(parts);
		return undefined;
	}

	const instance: TemplateInstance = {
		compiled: compiledTemplate,
		parts,
		rootTarget,
		rootNodes: hostRoots,
	};

	updateTemplateInstance(instance, template.values, deferredProperties, { keepReconnected: true });

	return instance;
}

/**
 * Builds the path resolver for one hydration pass.
 *
 * The first path segment selects a host root; the rest resolves inside that
 * node. An empty path is the parent of those roots — the blueprint fragment —
 * not the first root itself.
 */
function createHostPathResolver(hostRoots: readonly Node[]): HostPathResolver {
	return (path) => {
		if (path.length === 0) {
			return hostRoots[0]?.parentNode ?? undefined;
		}

		const root = hostRoots[path[0] ?? 0];

		return !root || path.length === 1 ? root : getNodeAtPath(root, path.slice(1));
	};
}

/**
 * Maps blueprint paths to hydrated DOM nodes, skipping synthetic child-slot comments and the nodes each slot owns.
 *
 * @remarks Blueprint paths count the start/end comments of child slots and the slot's placeholder positions, while the
 * server DOM holds only the rendered slot nodes. Element parts after a slot therefore cannot use the blueprint path
 * directly; the hydrated child ranges give each slot's actual extent so later static nodes resolve to the right
 * siblings.
 */
function createHydratedPathResolver(
	blueprint: DocumentFragment,
	hostRoots: readonly Node[],
	layout: HydrationLayout,
	ranges: ReadonlyMap<number, HydratedChildRange>,
): HostPathResolver {
	const rootNodes = new Map<number, Node>();
	let hostIndex = 0;

	for (let index = 0; index < blueprint.childNodes.length; index += 1) {
		const node = blueprint.childNodes[index]!;

		if (node.nodeType === 8) {
			const data = (node as Comment).data;

			if (data.startsWith(CHILD_BINDING_START_PREFIX) || data.startsWith(CHILD_BINDING_END_PREFIX)) continue;
		}

		const host = hostRoots[hostIndex];
		if (host) rootNodes.set(index, host);
		hostIndex += 1;
	}

	const groupsByPath = new Map(layout.groups.map((group) => [getPathKey(group.parentPath), group]));

	const resolveChild = (
		blueprintParent: Node,
		blueprintParentPath: readonly number[],
		targetIndex: number,
		actualParent: Node,
	): Node | undefined => {
		const group = groupsByPath.get(getPathKey(blueprintParentPath));
		const actualChildren = actualParent.childNodes;
		const blueprintChildren = blueprintParent.childNodes;

		if (!group) return actualChildren[targetIndex] ?? undefined;

		const slotsByBlueprintIndex = new Map(group.slots.map((slot) => [slot.blueprintStartIndex, slot]));
		let actualIndex = 0;

		for (let blueprintIndex = 0; blueprintIndex < blueprintChildren.length; blueprintIndex += 1) {
			const slot = slotsByBlueprintIndex.get(blueprintIndex);

			if (slot) {
				const range = ranges.get(slot.part.index);

				if (!range) return undefined;

				const occupied = range.commented ? range.nodeCount + 2 : range.nodeCount;
				const expectedStart = range.commented ? range.actualStartIndex - 1 : range.actualStartIndex;

				if (expectedStart !== actualIndex) return undefined;
				if (targetIndex === blueprintIndex || targetIndex === blueprintIndex + 1) return undefined;

				actualIndex += occupied;
				blueprintIndex += 1;
				continue;
			}

			if (blueprintIndex === targetIndex) return actualChildren[actualIndex] ?? undefined;
			actualIndex += 1;
		}

		return undefined;
	};

	return (path) => {
		if (path.length === 0) return hostRoots[0]?.parentNode ?? undefined;

		const rootIndex = path[0] ?? 0;
		const blueprintRoot = blueprint.childNodes[rootIndex];
		if (!blueprintRoot) return undefined;
		let blueprintParent: Node = blueprintRoot;
		let actualParent = rootNodes.get(rootIndex);
		if (!actualParent) return undefined;
		if (path.length === 1) return actualParent;

		const blueprintParentPath = [rootIndex];

		for (let index = 1; index < path.length; index += 1) {
			const targetIndex = path[index] ?? 0;
			const nextActual = resolveChild(blueprintParent, blueprintParentPath, targetIndex, actualParent);
			const nextBlueprint = blueprintParent.childNodes[targetIndex];

			if (!nextActual || !nextBlueprint) return undefined;

			actualParent = nextActual;
			blueprintParent = nextBlueprint;
			blueprintParentPath.push(targetIndex);
		}

		return actualParent;
	};
}

/** Collects a template's root nodes from `target` in blueprint order. */
function collectHostChildNodes(target: HTMLElement, nodeCount: number): Node[] {
	const rootNodes: Node[] = [];

	for (let index = 0; index < nodeCount; index += 1) {
		const node = target.childNodes[index];

		if (node) {
			rootNodes.push(node);
		}
	}

	return rootNodes;
}

function createHydratedLiveTemplateParts(
	blueprint: DocumentFragment,
	parts: readonly TemplatePart[],
	layout: HydrationLayout,
	values: readonly unknown[],
	hydratedChildRanges: ReadonlyMap<number, HydratedChildRange>,
	options: {
		indexPlan: TemplateHydrationIndexPlan;
		resolveHostNode: HostPathResolver;
		rootTarget: HTMLElement;
	},
): LiveTemplatePart[] {
	const { indexPlan, resolveHostNode, rootTarget } = options;
	const liveParts = new Map<TemplatePart, LiveTemplatePart>();

	for (const group of layout.elementGroups) {
		const targetNode = resolveHostNode(group.path);

		if (!(targetNode instanceof Element)) continue;

		hydrateElementGroup(group.parts, targetNode, liveParts, indexPlan);
	}

	for (const part of layout.hydrationOrder) {
		const liveChildPart = hydrateChildRangePart(
			part,
			blueprint,
			values,
			hydratedChildRanges,
			resolveHostNode,
			rootTarget,
			indexPlan,
		);

		if (liveChildPart) {
			liveParts.set(part, liveChildPart);
		}
	}

	const result: LiveTemplatePart[] = [];

	for (const part of parts) {
		const livePart = liveParts.get(part);

		if (livePart) {
			result.push(livePart);
		}
	}

	return result;
}

/** Resolves one element's attribute and text-content parts, cleaning its markers once before reconnecting them. */
function hydrateElementGroup(
	parts: readonly TemplatePart[],
	targetNode: Element,
	liveParts: Map<TemplatePart, LiveTemplatePart>,
	indexPlan: TemplateHydrationIndexPlan,
): void {
	const firstAttribute = parts.find((part) => part.type === 'attribute');

	if (firstAttribute?.type === 'attribute') {
		const firstIndex = indexPlan.attributeIndices.get(firstAttribute.index);
		const firstMarker =
			firstIndex === undefined ? firstAttribute.markerName : resolveHydrationMarkerAttributeName(firstIndex);

		if (hasShiftedHydrationMarkers(targetNode, firstMarker, firstIndex)) removeHydrationMarkers(targetNode);
	}

	for (const part of parts) {
		if (part.type === 'text-content') {
			liveParts.set(part, {
				committedText: '',
				element: targetNode,
				index: part.index,
				prefix: part.prefix,
				subscriptionSerial: 0,
				suffix: part.suffix,
				type: 'text-content',
			});
			continue;
		}

		if (part.type !== 'attribute') continue;

		const globalIndex = indexPlan.attributeIndices.get(part.index);
		const markerName =
			globalIndex === undefined ? part.markerName : resolveHydrationMarkerAttributeName(globalIndex);

		targetNode.removeAttribute(markerName);
		liveParts.set(part, createLiveAttributePart(part.binding, targetNode, part.index));
	}
}

/**
 * Reconnects one compiled child range against SSR DOM.
 *
 * @remarks The parent must be an Element. Any other node type means the tree no
 * longer matches the blueprint, so the part is left unrecovered and the caller
 * falls back to a client render.
 */
function hydrateChildRangePart(
	part: ChildTemplatePart,
	blueprint: DocumentFragment,
	values: readonly unknown[],
	hydratedChildRanges: ReadonlyMap<number, HydratedChildRange>,
	resolveHostNode: HostPathResolver,
	rootTarget: HTMLElement,
	indexPlan: TemplateHydrationIndexPlan,
): LiveTemplatePart | undefined {
	const hydratedRange = hydratedChildRanges.get(part.index);

	if (!hydratedRange) {
		return undefined;
	}

	const parentNode = resolveHostNode(hydratedRange.parentPath);

	if (!(parentNode instanceof Element)) {
		return undefined;
	}

	if (!hydratedRange.commented) {
		isolateHydratedTextRange(parentNode, blueprint, hydratedRange, values[part.index]);
	}

	const existingNodes = sliceHostNodes(parentNode, hydratedRange);
	const range = hydratedRange.owned
		? ownRange(parentNode, hydratedRange)
		: bracketRange(parentNode, hydratedRange, existingNodes);

	return {
		...range,
		index: part.index,
		mounted: hydrateMountedRangeContent(
			range,
			values[part.index],
			existingNodes,
			rootTarget,
			indexPlan.childBaseIndices.get(part.index) ?? 0,
		),
		type: 'child',
	};
}

function sliceHostNodes(parentNode: Element, { actualStartIndex, nodeCount }: HydratedChildRange): ChildNode[] {
	const hostNodes = parentNode.childNodes;
	const nodes: ChildNode[] = [];

	for (let index = actualStartIndex; index < actualStartIndex + nodeCount && index < hostNodes.length; index += 1) {
		nodes.push(hostNodes[index]!);
	}

	return nodes;
}

/** Uses the parent element as the range of the slot that is its only content, dropping any range comments. */
function ownRange(parentNode: Element, hydratedRange: HydratedChildRange): ChildRange {
	if (hydratedRange.commented) {
		parentNode.firstChild!.remove();
		parentNode.lastChild!.remove();
	}

	return { end: null, owner: parentNode, start: null };
}

/** Puts boundary markers around the slot's nodes, in place of its range comments when it has them. */
function bracketRange(parentNode: Element, hydratedRange: HydratedChildRange, existingNodes: readonly ChildNode[]) {
	const { actualStartIndex, nodeCount } = hydratedRange;
	const hostNodes = parentNode.childNodes;
	if (!hydratedRange.commented) {
		return bracketNodes(parentNode, existingNodes, hostNodes[actualStartIndex] ?? null);
	}

	const start = createBoundaryMarker();
	const end = createBoundaryMarker();
	const rangeEnd = hostNodes[actualStartIndex + nodeCount]!;
	hostNodes[actualStartIndex - 1]!.replaceWith(start);
	rangeEnd.replaceWith(end);
	return { end, start };
}
