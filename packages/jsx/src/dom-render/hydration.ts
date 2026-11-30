import type { TemplateResultLike } from '../types/index.ts';
import { planTemplateHydrationIndices, resolveHydrationMarkerAttributeName } from '../hydration/hydration-bindings.ts';
import { createBoundaryMarker } from './dom-operations.ts';
import { hydrateMountedRangeContent } from './hydration-mounted-range.ts';
import {
	collectHydratedChildRanges,
	countHydratedRangeNodes,
	getHydrationLayout,
	isolateCollapsedAdjacentTextRuns,
	isolateHydratedTextRange,
	type HydratedChildRange,
	type HydrationLayout,
} from './hydration-planning.ts';
import { disposeLiveTemplateParts } from './mounted-disposal.ts';
import { getNodeAtPath } from './path-utils.ts';
import { getCompiledTemplate } from './template-compiler.ts';
import { updateRangeContent } from './child-range-update.ts';
import { updateLiveAttributePart } from './live-attribute-update.ts';
import { updateLiveTextContentParts } from './live-text-content-update.ts';
import type { TemplateHydrationIndexPlan } from '../hydration/hydration-bindings.ts';
import type {
	ChildRange,
	ChildTemplatePart,
	DeferredPropertyBinding,
	LiveTemplatePart,
	MountedRangeContent,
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
	const layout = getHydrationLayout(compiledTemplate);
	const hydratedChildRanges = collectHydratedChildRanges(layout, template.values, resolveHostNode);

	if (layout.hasSharedParent) {
		isolateCollapsedAdjacentTextRuns(layout, template.values, hydratedChildRanges, resolveHostNode);
	}

	const parts = createHydratedLiveTemplateParts(
		compiledTemplate.blueprint.content,
		compiledTemplate.parts,
		layout,
		template.values,
		hydratedChildRanges,
		{
			indexPlan,
			resolveHostNode,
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

	applyHydratedValues(instance, template.values, deferredProperties);

	return instance;
}

/**
 * Writes `values` to a freshly hydrated instance, skipping child ranges that hydration already reconnected.
 *
 * @remarks A child range that hydrated as a template, a list or a reactive subscription already holds its value,
 * so passing it through {@link updateRangeContent} again would re-apply every nested binding once per level of
 * nesting. Text, node and empty ranges still reconcile here, which patches text the server rendered differently.
 */
function applyHydratedValues(
	instance: TemplateInstance,
	values: readonly unknown[],
	deferredProperties: DeferredPropertyBinding[],
): void {
	for (const part of instance.parts) {
		if (part.type === 'attribute') {
			updateLiveAttributePart(part, values[part.index], deferredProperties);
		} else if (part.type === 'child' && !HYDRATED_CONTENT_KINDS.has(part.mounted.kind)) {
			part.mounted = updateRangeContent(
				part,
				values[part.index],
				part.mounted,
				instance.rootTarget,
				deferredProperties,
			);
		}
	}

	updateLiveTextContentParts(instance.parts, values, instance.rootTarget);
}

const HYDRATED_CONTENT_KINDS: ReadonlySet<MountedRangeContent['kind']> = new Set([
	'keyed-list',
	'mixed-list',
	'subscription',
	'template',
]);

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

	for (const part of layout.elementParts) {
		const livePart = hydrateElementBoundPart(part, resolveHostNode, indexPlan, rootTarget);

		if (livePart) {
			liveParts.set(part, livePart);
		}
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

/** Resolves attribute and text-content parts against the host; child ranges are handled separately. */
function hydrateElementBoundPart(
	part: TemplatePart,
	resolveHostNode: HostPathResolver,
	indexPlan: TemplateHydrationIndexPlan,
	rootTarget: HTMLElement,
): LiveTemplatePart | undefined {
	if (part.type !== 'attribute' && part.type !== 'text-content') {
		return undefined;
	}

	const targetNode = resolveHostNode(part.path);

	if (!(targetNode instanceof Element)) {
		return undefined;
	}

	if (part.type === 'text-content') {
		return {
			committedText: '',
			element: targetNode,
			index: part.index,
			subscriptionSerial: 0,
			type: 'text-content',
		};
	}

	const globalIndex = indexPlan.attributeIndices.get(part.index);

	targetNode.removeAttribute(
		globalIndex === undefined ? part.markerName : resolveHydrationMarkerAttributeName(globalIndex),
	);

	return {
		binding: part.binding,
		element: targetNode,
		index: part.index,
		rootTarget,
		subscriptionSerial: 0,
		type: 'attribute',
	};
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
	const start = createBoundaryMarker();
	const end = createBoundaryMarker();

	if (hydratedRange.commented) {
		const rangeEnd = hostNodes[actualStartIndex + nodeCount]!;
		hostNodes[actualStartIndex - 1]!.replaceWith(start);
		rangeEnd.replaceWith(end);
	} else if (existingNodes.length === 0) {
		parentNode.insertBefore(start, hostNodes[actualStartIndex] ?? null);
		parentNode.insertBefore(end, start.nextSibling);
	} else {
		existingNodes[0]!.before(start);
		existingNodes[existingNodes.length - 1]!.after(end);
	}

	return { end, start };
}
