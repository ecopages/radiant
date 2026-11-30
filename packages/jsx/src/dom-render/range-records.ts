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
		return { kind: 'text', node: nodes[0] };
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
	const start = createBoundaryMarker();
	const end = createBoundaryMarker();
	parentNode.insertBefore(start, referenceNode);
	parentNode.insertBefore(end, referenceNode);
	return {
		end,
		mounted: { kind: 'empty' },
		start,
		value: undefined,
	};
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
	const start = createBoundaryMarker();
	const end = createBoundaryMarker();
	const record: MountedRangeRecord = { end, mounted: { kind: 'empty' }, start, value: undefined };

	if (!parentNode) {
		return record;
	}

	const first = existingNodes[0];
	const last = existingNodes[existingNodes.length - 1];
	parentNode.insertBefore(start, first ?? referenceNode);
	parentNode.insertBefore(end, last ? last.nextSibling : referenceNode);
	return record;
}
