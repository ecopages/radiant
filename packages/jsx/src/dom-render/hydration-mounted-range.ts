import { countHydrationMarkers } from '../hydration/hydration-bindings.ts';
import { isEmptyChild } from '../warnings/dev-warnings.ts';
import { isCustomElementSubtreeRoot } from '../hydration/hydration-subtree-policy.ts';
import { isKeyedJsxValue } from '../types/renderable-guards.ts';
import { hydrateTemplateInstance } from './hydration.ts';
import { takesChildrenValue } from '../factory/jsx-factory.ts';
import { getCompiledTemplate } from './template-compiler.ts';
import type { JsxKey, JsxRenderable, TemplateResultLike } from '../types/index.ts';
import { hydrateReactiveChildSource, updateRangeContent } from './child-range-update.ts';
import { getRangeParent } from './child-range.ts';
import {
	isEmptyTextNode,
	isServerRenderingOf,
	isServerRenderingOfMarkup,
	lineUpAuthoredChildren,
	takeHydratedChildNodes,
	type HydrationLayout,
} from './hydration-planning.ts';
import { disposeMountedRangeContent } from './mounted-disposal.ts';
import { createHydratedRangeRecord, mountedContentFromNodes } from './range-records.ts';
import {
	canRenderAsTextNode,
	runRangePass,
	getIterableChildren,
	getKeyedChildren,
	isIterableRenderable,
	isJsxNodeLike,
	isReactiveChildSource,
	isTemplateResultLike,
	readKeys,
	unwrapKeyedValue,
	withKeys,
} from './runtime-helpers.ts';
import type {
	ChildRange,
	MountedKeyedList,
	MountedMixedList,
	MountedRangeContent,
	MountedRangeRecord,
	TemplateInstance,
} from './types.ts';

/**
 * Rebuilds mounted range bookkeeping around hydrated nodes.
 *
 * The goal is to preserve SSR DOM identity where possible while still restoring
 * the richer runtime structures needed for subscriptions, grouped children, and
 * nested template updates.
 *
 * @remarks A reactive value reconnects its current snapshot to the server nodes, then subscribes. The server
 * rendered its snapshot in a marker namespace of its own, so the snapshot hydrates from index 0.
 * The snapshot can be reactive too, and is then followed in the same way.
 */
export function hydrateMountedRangeContent(
	range: ChildRange,
	value: unknown,
	existingNodes: readonly Node[],
	rootTarget: HTMLElement,
	bindingBaseIndex: number,
): MountedRangeContent {
	const nextValue = unwrapKeyedValue(value);
	const mounted = isReactiveChildSource(nextValue)
		? hydrateReactiveChildSource(range, nextValue, mountedContentFromNodes(existingNodes), rootTarget, (snapshot) =>
				hydrateMountedRangeContent(range, snapshot, existingNodes, rootTarget, 0),
			)
		: hydrateMountedRangeContentSnapshot(range, nextValue, existingNodes, rootTarget, bindingBaseIndex);

	return withKeys(mounted, readKeys(value));
}

function hydrateMountedRangeContentSnapshot(
	range: ChildRange,
	nextValue: unknown,
	existingNodes: readonly Node[],
	rootTarget: HTMLElement,
	bindingBaseIndex: number,
): MountedRangeContent {
	const bootstrapMounted = mountedContentFromNodes(existingNodes);

	if (isTemplateResultLike(nextValue)) {
		const hydratedTemplateInstance = hydrateTemplateRange(nextValue, existingNodes, rootTarget, bindingBaseIndex);

		if (hydratedTemplateInstance) {
			return { instance: hydratedTemplateInstance, kind: 'template' };
		}
	}

	const iterableChildren = getIterableChildren(nextValue);

	if (iterableChildren) {
		const hydratedListState = hydrateListRangeContent(
			range,
			iterableChildren,
			existingNodes,
			rootTarget,
			bindingBaseIndex,
		);

		if (hydratedListState) {
			return hydratedListState;
		}
	}

	// Anything still unresolved is reconciled against the SSR nodes as-is. Text-like
	// values keep their existing node so hydration patches `data` instead of
	// replacing it; every other shape rebuilds from the bootstrap snapshot.
	if (!needsReconciliationAgainstSsrNodes(nextValue, existingNodes)) {
		return bootstrapMounted;
	}

	return runRangePass((deferredProperties) =>
		updateRangeContent(range, nextValue, bootstrapMounted, rootTarget, deferredProperties),
	);
}

/**
 * Returns whether a hydrated range still needs a reconciliation pass, or whether the
 * SSR nodes already represent the value exactly.
 */
function needsReconciliationAgainstSsrNodes(nextValue: unknown, existingNodes: readonly Node[]): boolean {
	if (isTemplateResultLike(nextValue) || isIterableRenderable(nextValue)) {
		return true;
	}

	if (isEmptyChild(nextValue) || isEmptyTextNode(nextValue)) {
		return true;
	}

	if (isJsxNodeLike(nextValue)) {
		return !isServerRenderingOfMarkup(nextValue, existingNodes);
	}

	return canRenderAsTextNode(nextValue);
}

/**
 * Reconnects one template child of a range against the SSR nodes it already owns.
 *
 * Delegates to the full template hydrator instead of reimplementing a reduced
 * version of it, so a child carrying dynamic content reconnects exactly like a
 * root template does rather than being discarded and rebuilt.
 *
 * @param bindingBaseIndex First global SSR marker index owned by this child.
 * @returns The mounted instance, or `undefined` when the child cannot be recovered.
 */
function hydrateTemplateRange(
	template: TemplateResultLike,
	existingNodes: readonly Node[],
	rootTarget: HTMLElement,
	bindingBaseIndex: number,
): TemplateInstance | undefined {
	if (existingNodes.length === 0 || !isServerRenderingOf(template, existingNodes)) {
		return undefined;
	}

	const isCustomElement = isCustomElementSubtreeRoot(template.rootLocalName ?? '');
	const layout = isCustomElement ? layOutCustomElement(template, existingNodes[0] as Element) : undefined;

	if (isCustomElement && !layout) {
		return undefined;
	}

	return runRangePass((deferredProperties) =>
		hydrateTemplateInstance(template, rootTarget, deferredProperties, {
			bindingBaseIndex,
			hostRoots: existingNodes,
			layout,
			rootTarget,
		}),
	);
}

/**
 * The layout with which the parent reconnects a custom-element child in place, or `undefined` when it cannot keep
 * the server node.
 *
 * @remarks A custom element's content belongs to the element: SSR serialized it through the render hook, and the
 * element hydrates it itself. A children-value host has no authored DOM children in its template, so the parent binds
 * only the host's own parts and the children value reaches the host's renderer. Any other host must be defined and
 * hold the authored children, see {@link lineUpAuthoredChildren}. Otherwise the child is rendered anew.
 */
export function layOutCustomElement(template: TemplateResultLike, host: Element): HydrationLayout | undefined {
	return globalThis.customElements?.get(template.rootLocalName!) && !fillsRenderedElement(template)
		? lineUpAuthoredChildren(template, host)
		: undefined;
}

/**
 * Whether a template puts DOM children inside a custom-element root that is not defined yet, or whose class takes
 * its children as a value (the template was created before the tag was defined).
 *
 * @remarks The element's server markup can hold its own rendered content where the template's children would go,
 * so such a root is rendered rather than hydrated, as before hydration counted the markers inside custom elements.
 * A defined element that takes DOM children keeps hydrating them.
 */
export function fillsRenderedElement(template: TemplateResultLike): boolean {
	const localName = template.rootLocalName ?? '';

	return (
		isCustomElementSubtreeRoot(localName) &&
		(!globalThis.customElements?.get(localName) || takesChildrenValue(localName)) &&
		!!getCompiledTemplate(template).blueprint.content.firstChild?.hasChildNodes()
	);
}

/**
 * Wraps each child of an iterable range in its own hydrated sub-range.
 *
 * Keyed and indexed lists walk the SSR nodes identically — only how a child's
 * ownership is recorded differs — so the traversal is shared and the list flavour
 * is decided once, up front.
 *
 * @returns The mounted list state, or `undefined` when the SSR nodes do not line up
 *   with the child values. Partial work is disposed before the caller falls back
 *   to reconciliation, including boundary markers already inserted around recovered
 *   siblings.
 */
function hydrateListRangeContent(
	range: ChildRange,
	children: readonly unknown[],
	existingNodes: readonly Node[],
	rootTarget: HTMLElement,
	bindingBaseIndex: number,
): MountedKeyedList | MountedMixedList | undefined {
	const keyedChildren = getKeyedChildren(children);
	const keyedRecords = new Map<JsxKey, MountedRangeRecord>();
	const mixedEntries: MountedMixedList['entries'] = [];
	const adopted: MountedRangeRecord[] = [];
	let nextNodeIndex = 0;
	let nextBindingIndex = bindingBaseIndex;

	for (const child of children) {
		const keyedChild = isKeyedJsxValue(child) ? child : undefined;
		const childValue = keyedChild ? keyedChild.value : child;
		const { nodes: childNodes, span } = takeHydratedChildNodes(childValue, existingNodes, nextNodeIndex);

		if (nextNodeIndex + span > existingNodes.length) {
			disposeHydratedListRecords(adopted);
			return undefined;
		}

		const record = createHydratedRangeRecord(
			childNodes,
			existingNodes[nextNodeIndex + span] ?? range.end,
			getRangeParent(range),
		);
		record.mounted = hydrateMountedRangeContent(record, childValue, childNodes, rootTarget, nextBindingIndex);
		nextNodeIndex += span;
		// Children are laid out in SSR order, so each consumes the slice of the global
		// marker namespace that its own subtree emitted.
		nextBindingIndex += countHydrationMarkers(childValue as JsxRenderable);
		adopted.push(record);

		if (keyedChild) {
			record.value = childValue;
			keyedRecords.set(keyedChild.key, record);
		}

		mixedEntries.push({ key: keyedChild?.key, record });
	}

	if (nextNodeIndex !== existingNodes.length) {
		disposeHydratedListRecords(adopted);
		return undefined;
	}

	return keyedChildren
		? { kind: 'keyed-list', records: keyedRecords }
		: { entries: mixedEntries, kind: 'mixed-list' };
}

function disposeHydratedListRecords(records: readonly MountedRangeRecord[]): void {
	for (const record of records) {
		record.start.remove();
		record.end.remove();
		disposeMountedRangeContent(record.mounted);
	}
}
