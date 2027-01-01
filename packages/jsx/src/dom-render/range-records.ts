import { createBoundaryMarker } from './dom-operations.ts';
import type { MountedRangeContent, MountedRangeRecord } from './types.ts';

/**
 * Classifies SSR nodes as the mounted content they already represent.
 *
 * Empty slices stay empty, a lone text node stays a text part, and anything else
 * is tracked as an opaque node list until a later pass reconciles it.
 */
export function mountedContentFromNodes(nodes: readonly Node[]): MountedRangeContent {
	if (nodes.length === 0) {
		return { kind: 'empty' };
	}

	if (nodes.length === 1 && nodes[0] instanceof Text) {
		return { kind: 'text', node: nodes[0], written: undefined };
	}

	return { kind: 'nodes', nodes };
}

/**
 * Allocates a new empty {@link MountedRangeRecord} with fresh boundary markers
 * inserted immediately before `referenceNode`, or at the end of `parentNode` when it is `null`.
 *
 * @param parentNode Parent that receives the boundary pair.
 * @param referenceNode Node before which the new boundary pair is inserted.
 */
export function createRangeRecord(parentNode: ParentNode, referenceNode: ChildNode | null): MountedRangeRecord {
	const { end, start } = bracketNodes(parentNode, [], referenceNode);
	return { end, mounted: { kind: 'empty' }, start, value: undefined };
}

/**
 * Wraps an existing slice of SSR DOM nodes in a {@link MountedRangeRecord} by
 * inserting boundary markers around them.
 *
 * When `existingNodes` is empty, both markers are inserted before `referenceNode`, or at the end of `parentNode`
 * when it is `null`. Otherwise, the start marker is placed before the first node and the end marker after the last.
 *
 * @param existingNodes SSR nodes to enclose.
 * @param referenceNode The node after the slice, or `null` when the slice ends its parent.
 * @param parentNode The parent that holds the slice.
 */
export function createHydratedRangeRecord(
	existingNodes: readonly Node[],
	referenceNode: Node | null,
	parentNode: ParentNode | null,
): MountedRangeRecord {
	const { end, start } = parentNode
		? bracketNodes(parentNode, existingNodes, referenceNode)
		: { end: createBoundaryMarker(), start: createBoundaryMarker() };

	return { end, mounted: { kind: 'empty' }, start, value: undefined };
}

/**
 * Inserts a pair of boundary markers around `nodes` in `parentNode`, or both before `referenceNode` when `nodes` is
 * empty, at the end of `parentNode` when that is `null` too.
 */
export function bracketNodes(
	parentNode: ParentNode,
	nodes: readonly Node[],
	referenceNode: Node | null,
): { end: Text; start: Text } {
	const start = createBoundaryMarker();
	const end = createBoundaryMarker();
	const last = nodes[nodes.length - 1];
	parentNode.insertBefore(start, nodes[0] ?? referenceNode);
	parentNode.insertBefore(end, last ? last.nextSibling : referenceNode);
	return { end, start };
}
