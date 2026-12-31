/**
 * Marks a reactive child that a view creates anew on every render, but that may keep the one already mounted in its
 * place.
 *
 * @remarks A function component has no instance: it runs again on every render and returns a new object. The renderer
 * keeps a subscription only for the same object, so such a child would lose what its mount built, such as the rows of
 * {@link MapItems}. With this mark, a child that meets one with the same `key` in the same place hands it its latest
 * props through `adopt` instead, and the mounted one stays. The state then belongs to the place in the view, as a
 * component instance's does in other renderers, so two places that read one list each keep their own.
 */
export const REUSABLE_SOURCE = Symbol('@ecopages/jsx.reusable-source');

export type ReusableSourceMark = {
	/** What the child reads; a child with another `key` replaces the mounted one. */
	readonly key: unknown;
	/** Takes the props of `next`, the child created by the latest render. */
	adopt(next: ReusableSourceMark): void;
};

/** Hands `next` to `mounted` and returns `true` when `mounted` can stay in its place. */
export function reuseMountedSource(mounted: unknown, next: unknown): boolean {
	const mountedMark = (mounted as { [REUSABLE_SOURCE]?: ReusableSourceMark })[REUSABLE_SOURCE];
	const nextMark = (next as { [REUSABLE_SOURCE]?: ReusableSourceMark })[REUSABLE_SOURCE];

	if (!mountedMark || !nextMark || mountedMark.key !== nextMark.key) return false;

	mountedMark.adopt(nextMark);
	return true;
}
