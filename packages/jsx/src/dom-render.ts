import { mountReactiveChildSource, updateRangeContent } from './dom-render/child-range-update.ts';
import { createBoundaryMarker } from './dom-render/dom-operations.ts';
import { captureFocusSnapshot, restoreFocusSnapshot } from './dom-render/focus-snapshot.ts';
import { countHydratedRangeNodes, isServerRenderingOf } from './dom-render/hydration-planning.ts';
import { hydrateIterableRoot } from './dom-render/hydration-iterable.ts';
import { hydrateTemplateInstance } from './dom-render/hydration.ts';
import { fillsRenderedElement, layOutCustomElement } from './dom-render/hydration-mounted-range.ts';
import { disposeMountedRoot } from './dom-render/mounted-disposal.ts';
import {
	isReactiveChildSource,
	isTemplateResultLike,
	readKeys,
	readReactiveChildSourceValue,
	runRootPass,
	unwrapKeyedValue,
	withKeys,
} from './dom-render/runtime-helpers.ts';
import type {
	DeferredPropertyBinding,
	MountedRangeContent,
	MountedRoot,
	TemplateInstance,
} from './dom-render/types.ts';

export { pauseSubscriptions, resumeSubscriptions } from './dom-render/runtime-helpers.ts';
import { containsHydrationMarker } from './hydration/hydration-bindings.ts';
import { isCustomElementSubtreeRoot } from './hydration/hydration-subtree-policy.ts';
import { isIterableRenderable } from './types/renderable-guards.ts';
import type { JsxRenderable, TemplateResultLike } from './types/index.ts';

/**
 * Per-root render state.
 *
 * A mounted root is just a child range that happens to span the whole host, so
 * every root reuses the same reconciliation engine as any nested dynamic slot.
 */
const ROOT_RENDER_STATE = new WeakMap<HTMLElement, MountedRoot>();

/**
 * Imperative handle returned by {@link createRoot} for managing a mounted JSX tree.
 *
 * Provides `render`, `hydrate`, and `unmount` methods so application entry-points can
 * drive the renderer without importing the lower-level `render`/`hydrate` functions
 * directly.
 */
export interface JsxRoot {
	render: (element: JsxRenderable) => void;
	hydrate: (element: JsxRenderable) => void;
	unmount: () => void;
}

/**
 * Renders a JSX value into a target element.
 *
 * The root is reconciled through the same range engine used for nested child
 * slots, so every value shape behaves identically at the root as it does inside a
 * template: stable templates patch in place, keyed lists preserve identity, text
 * updates mutate node data, and reactive sources stay subscribed.
 */
export function render(element: JsxRenderable, target: HTMLElement): void {
	const focusSnapshot = captureFocusSnapshot(target);
	const root = getOrCreateMountedRoot(target);

	runRootPass((deferredProperties) => {
		root.mounted = updateRangeContent(root, element, root.mounted, target, deferredProperties);
	});
	restoreFocusSnapshot(target, focusSnapshot);
}

/**
 * Hydrates an SSR-rendered JSX subtree by attaching event and property bindings in place.
 *
 * Falls back to a full client render whenever the SSR DOM cannot be reconnected.
 */
export function hydrate(element: JsxRenderable, target: HTMLElement): void {
	const currentRenderState = ROOT_RENDER_STATE.get(target);

	if (currentRenderState) {
		disposeMountedRoot(currentRenderState);
	}

	ROOT_RENDER_STATE.delete(target);

	const focusSnapshot = captureFocusSnapshot(target);
	const rootValue = unwrapKeyedValue(element);
	const reconnectValue = isReactiveChildSource(rootValue)
		? (readReactiveChildSourceValue(rootValue) as JsxRenderable)
		: element;
	let root: ReturnType<typeof adoptHydratedRootRange> | undefined;
	const reconnectedContent = runRootPass(
		(deferredProperties) => {
			const content = reconnectSsrRoot(reconnectValue, target, deferredProperties);
			if (content) root = adoptHydratedRootRange(target, withKeys(content, readKeys(reconnectValue)));
			return content;
		},
		(content) => content !== undefined,
	);

	if (!reconnectedContent || !root) {
		render(element, target);
		return;
	}

	if (isReactiveChildSource(rootValue)) {
		root.mounted = withKeys(
			mountReactiveChildSource(root, rootValue, reconnectedContent, target),
			readKeys(element),
		);
	}

	ROOT_RENDER_STATE.set(target, root);
	restoreFocusSnapshot(target, focusSnapshot);
}

/**
 * Reconnects SSR DOM for a template or iterable root.
 *
 * Other shapes — including primitives and leftover marker trees — return
 * `undefined` so {@link hydrate} can fall back to a full client render, as does a
 * custom-element root it cannot hydrate ({@link fillsRenderedElement}). Reactive
 * wrappers are unwrapped by the caller before this runs.
 *
 * @remarks A view without a binding on an element leaves no marker, so markers cannot tell server output from other
 * content, such as a loading placeholder. Without one, content the server cannot have written for this view is
 * rendered anew: another number of root nodes, or an attribute on a plain element, which always comes with a marker.
 * Anything else that differs is corrected, as it is with markers.
 *
 * @returns The reconnected range content, or `undefined` when the DOM cannot be recovered.
 */
function reconnectSsrRoot(
	element: JsxRenderable,
	target: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedRangeContent | undefined {
	const nextValue = unwrapKeyedValue(element);
	const hasMarkers = containsHydrationMarker(target, true);

	if (!target.firstChild || (!hasMarkers && hasPlainAttribute(target))) {
		return undefined;
	}

	if (isTemplateResultLike(nextValue)) {
		const instance = reconnectRootTemplate(nextValue, target, deferredProperties, hasMarkers);
		return instance ? { instance, kind: 'template' } : undefined;
	}

	return isIterableRenderable(nextValue)
		? hydrateIterableRoot(nextValue, target, deferredProperties, { rootTarget: target })
		: undefined;
}

function reconnectRootTemplate(
	template: TemplateResultLike,
	target: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
	hasMarkers: boolean,
): TemplateInstance | undefined {
	const { rootLocalName } = template;
	const firstChild = target.firstChild!;

	if (
		fillsRenderedElement(template) ||
		(rootLocalName && !isServerRenderingOf(template, [firstChild])) ||
		(!hasMarkers && target.childNodes.length !== countHydratedRangeNodes(template))
	) {
		return undefined;
	}

	const isCustomElement = isCustomElementSubtreeRoot(rootLocalName ?? '');
	const layout = isCustomElement ? layOutCustomElement(template, firstChild as Element) : undefined;
	if (isCustomElement && !layout && !hasMarkers) return undefined;

	return hydrateTemplateInstance(template, target, deferredProperties, { layout });
}

/**
 * Whether an element inside `target` has an attribute that did not come from an element that owns its content.
 *
 * @remarks A custom element and an element with its own client root set their attributes and content themselves. A
 * script is not part of the view, as in {@link hydrateIterableRoot}.
 */
function hasPlainAttribute(target: Element): boolean {
	return Array.from(target.children).some(
		(child) =>
			child.localName !== 'script' &&
			!isCustomElementSubtreeRoot(child.localName) &&
			!ROOT_RENDER_STATE.has(child as HTMLElement) &&
			(child.attributes.length > 0 || hasPlainAttribute(child)),
	);
}

function getOrCreateMountedRoot(target: HTMLElement): MountedRoot {
	const existingRoot = ROOT_RENDER_STATE.get(target);

	if (existingRoot) {
		return existingRoot;
	}

	target.replaceChildren();

	const startMarker = createBoundaryMarker();
	const endMarker = createBoundaryMarker();
	target.append(startMarker, endMarker);

	const root: MountedRoot = { end: endMarker, mounted: { kind: 'empty' }, start: startMarker };
	ROOT_RENDER_STATE.set(target, root);
	return root;
}

/**
 * Brackets already-hydrated SSR content with boundary markers so later renders
 * reconcile it through the same range engine as a client-mounted root.
 *
 * Markers are added only after reconnection completes, because hydration resolves
 * blueprint paths against the host's original child indexes.
 */
function adoptHydratedRootRange(target: HTMLElement, mounted: MountedRangeContent): MountedRoot {
	const startMarker = createBoundaryMarker();
	const endMarker = createBoundaryMarker();

	target.prepend(startMarker);
	target.append(endMarker);

	return { end: endMarker, mounted, start: startMarker };
}

export { hasHydrationMarkers } from './hydration/hydration-bindings.ts';

/**
 * Creates a small root API for imperative mounting from plain application entrypoints.
 */
export function createRoot(target: HTMLElement): JsxRoot {
	return {
		render(element: JsxRenderable) {
			render(element, target);
		},
		hydrate(element: JsxRenderable) {
			hydrate(element, target);
		},
		unmount() {
			const currentRenderState = ROOT_RENDER_STATE.get(target);

			if (currentRenderState) {
				disposeMountedRoot(currentRenderState);
			}

			ROOT_RENDER_STATE.delete(target);
			target.replaceChildren();
		},
	};
}
