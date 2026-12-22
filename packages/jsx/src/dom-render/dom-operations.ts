import {
	DETACHED_INSERTION_POINT_WARNING,
	DOM_RANGE_ANCHOR_DRIFT_WARNING,
	warnRuntime,
} from '../warnings/dev-warnings.ts';
import { mayEmitOrParseRawOuterHtml } from '../types/renderable-guards.ts';
import type { JsxNodeLike } from '../types/index.ts';

/**
 * Removes all DOM nodes that sit between `startMarker` and `endMarker` (exclusive).
 *
 * The boundary markers themselves are left in place so the range remains bookmarked
 * for future content.
 *
 * @param startMarker Start boundary text node.
 * @param endMarker End boundary text node.
 *
 * @remarks Removes the nodes one by one rather than through a DOM `Range`. Browsers keep every `Range` live until
 * garbage collection and update each one on every DOM mutation, so a `Range` per call made a list render quadratic.
 * It first walks to `endMarker`: when `endMarker` does not follow `startMarker` (markers moved by outside code), it
 * warns and removes nothing, as a collapsed `Range` did.
 */
export function clearRangeBetween(startMarker: ChildNode, endMarker: ChildNode): void {
	const parentNode = startMarker.parentNode;

	if (parentNode && parentNode === endMarker.parentNode) {
		let node = startMarker.nextSibling;
		while (node && node !== endMarker) node = node.nextSibling;

		if (node !== endMarker) {
			warnRuntime(DOM_RANGE_ANCHOR_DRIFT_WARNING, 'clearRangeBetween', {
				code: 'dom-range-anchor-drift:clear',
			});
			return;
		}

		for (let current = startMarker.nextSibling; current !== endMarker;) {
			const next: ChildNode | null = current!.nextSibling;
			parentNode.removeChild(current!);
			current = next;
		}
		return;
	}

	warnRuntime(DOM_RANGE_ANCHOR_DRIFT_WARNING, 'clearRangeBetween', {
		code: 'dom-range-anchor-drift:clear',
	});

	let currentNode = startMarker.nextSibling;

	while (currentNode && currentNode !== endMarker) {
		const nextNode = currentNode.nextSibling;
		currentNode.remove();
		currentNode = nextNode;
	}
}

/**
 * Creates an empty text node used as a lightweight, invisible boundary marker.
 *
 * Empty text nodes are chosen over comment nodes because they have zero visible
 * rendering cost and are easy to distinguish from user-authored content.
 */
export function createBoundaryMarker(): Text {
	return document.createTextNode('');
}

/**
 * Converts a {@link JsxNodeLike} into real DOM nodes.
 *
 * Preference order:
 * 1. Branded `outerHTML` — parsed via a temporary `<template>` element.
 *    Unbranded `outerHTML` is mounted as a text node instead.
 * 2. `nodeType === Node.TEXT_NODE` — creates a text node from `textContent`.
 * 3. `childNodes` array — each child is recursively converted and flattened.
 * 4. `textContent` — single text node fallback.
 *
 * @param value Node-like value to materialize.
 * @returns Array of concrete DOM nodes.
 */
export function createNodesFromJsxNodeLike(value: JsxNodeLike): Node[] {
	if (typeof value.outerHTML === 'string') {
		const outerHTML = value.outerHTML;

		if (!mayEmitOrParseRawOuterHtml(value)) {
			return [document.createTextNode(outerHTML)];
		}

		const template = document.createElement('template');
		template.innerHTML = outerHTML;
		return Array.from(template.content.childNodes);
	}

	if (value.nodeType === Node.TEXT_NODE) {
		return [document.createTextNode(value.textContent ?? '')];
	}

	if (Array.isArray(value.childNodes)) {
		return value.childNodes.flatMap((child) => createNodesFromJsxNodeLike(child));
	}

	return value.textContent ? [document.createTextNode(value.textContent)] : [];
}

/**
 * Inserts `nodes` into the DOM immediately before `referenceNode`, several nodes through a single
 * `DocumentFragment` so that the insertion triggers at most one layout, and a single node directly.
 *
 * No-ops when `nodes` is empty.
 *
 * @remarks
 * Degrades to a runtime warning (instead of throwing) when the reference node has no
 * parent, or when any inserted node already contains the reference — both are illegal
 * `insertBefore` targets that otherwise surface as uncaught DOMExceptions during
 * hydration. Callers can fall back after the warning.
 *
 * @param referenceNode Node before which the new nodes are inserted.
 * @param nodes Nodes to insert.
 */
export function insertNodesBefore(referenceNode: Node, nodes: readonly Node[]): void {
	if (nodes.length === 0) {
		return;
	}

	if (!referenceNode.parentNode) {
		warnRuntime(DETACHED_INSERTION_POINT_WARNING, undefined, {
			code: 'dom-range-anchor-drift:insert',
		});
		return;
	}

	for (const node of nodes) {
		if (node.contains(referenceNode)) {
			warnRuntime(DETACHED_INSERTION_POINT_WARNING, undefined, {
				code: 'dom-range-anchor-drift:insert',
			});
			return;
		}
	}

	if (nodes.length === 1) {
		referenceNode.parentNode.insertBefore(nodes[0]!, referenceNode);
		return;
	}

	const fragment = document.createDocumentFragment();

	for (const node of nodes) {
		fragment.append(node);
	}

	referenceNode.parentNode.insertBefore(fragment, referenceNode);
}

/**
 * Moves the entire node range `[start, end]` (inclusive) to immediately before
 * `referenceNode` in a single fragment operation.
 *
 * No-ops when `referenceNode` is already `start`, falls within the range, or already
 * immediately follows the range. The last case preserves custom-element lifecycle state
 * when reconciliation has already placed the range correctly.
 *
 * @param start First node of the range to move.
 * @param end Last node of the range to move, which can be `start`.
 * @param referenceNode Target reference node, or `null` to move the range to the end of `parentNode`.
 * @param parentNode Parent that receives the range when `referenceNode` is `null`.
 */
export function moveRangeBefore(
	start: ChildNode,
	end: ChildNode,
	referenceNode: Node | null,
	parentNode: ParentNode | null = referenceNode?.parentNode ?? null,
): void {
	if (
		referenceNode === start ||
		end.nextSibling === referenceNode ||
		(referenceNode && isNodeWithinRange(referenceNode, start, end))
	) {
		return;
	}

	if (!start.parentNode || start.parentNode !== end.parentNode) {
		warnRuntime(DOM_RANGE_ANCHOR_DRIFT_WARNING, 'moveRangeBefore', {
			code: 'dom-range-anchor-drift:move',
		});
		return;
	}

	const nodes: Node[] = [];
	let currentNode: Node | null = start;

	while (currentNode) {
		nodes.push(currentNode);

		if (currentNode === end) {
			break;
		}

		currentNode = currentNode.nextSibling;
	}

	if (nodes.length > 0) {
		if (!parentNode) {
			return;
		}

		const fragment = document.createDocumentFragment();

		for (const node of nodes) {
			fragment.append(node);
		}

		parentNode.insertBefore(fragment, referenceNode);
	}
}

/**
 * Returns `true` when `target` sits within the sibling range `[start, end]` (inclusive).
 *
 * Used by {@link moveRangeBefore} to guard against moves where the reference node is
 * already inside the range being moved.
 *
 * @param target Node to test.
 * @param start Start boundary of the range.
 * @param end End boundary of the range.
 */
function isNodeWithinRange(target: Node, start: ChildNode, end: ChildNode): boolean {
	let currentNode: Node | null = start;

	while (currentNode) {
		if (currentNode === target) {
			return true;
		}

		if (currentNode === end) {
			return false;
		}

		currentNode = currentNode.nextSibling;
	}

	return false;
}
