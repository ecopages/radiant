import { getActiveSsrRenderContext, withActiveSsrRenderContext } from './ssr-render-scope.ts';

/** Where the ids of one server render, or of one piece of async content in it, are counted. */
export type RenderIds = {
	/** The caller's prefix for the render. A render that was given none has a random one from its first id on. */
	idPrefix: string | undefined;
	/** The numbers of the async content around this one, outermost first, each followed by `-`. */
	path: string;
	next: number;
};

export function createRenderIds(idPrefix: string | undefined): RenderIds {
	return { idPrefix, path: '', next: 0 };
}

/** The ids of the active render, unless `idPrefix` names another one. */
export function getActiveRenderIds(idPrefix?: string): RenderIds | undefined {
	const active = getActiveSsrRenderContext()?.renderIds;
	return idPrefix === undefined || active?.idPrefix === idPrefix ? active : undefined;
}

function resolvePrefix(ids: RenderIds): string {
	return (ids.idPrefix ??= crypto.randomUUID().replace(/-/g, ''));
}

/**
 * Reserves a count of its own for async content, and returns what runs that content with it.
 *
 * @remarks Async content renders whenever it is ready, so its order in time must not change an id. Call this where the
 * content is placed, in the order of the markup.
 */
export function forkRenderIds(): <T>(render: () => T) => T {
	const parent = getActiveRenderIds();
	if (!parent) return (render) => render();

	const renderIds: RenderIds = { idPrefix: resolvePrefix(parent), path: `${parent.path}${parent.next++}-`, next: 0 };
	return (render) => {
		const active = getActiveSsrRenderContext();
		return withActiveSsrRenderContext({ ...active, hydrate: active?.hydrate ?? false, renderIds }, render);
	};
}

/**
 * An id no other element of the active server render gets, or `undefined` outside a server render.
 *
 * @remarks It is the `idPrefix` of the render, `_ssr` and the place of the call in the render, so the same render gives
 * the same ids each time. A render without an `idPrefix` starts them with a random token instead: only its caller knows
 * which other renders the document holds.
 *
 * It is made for custom element hosts, which are created as the markup is written. A function component runs when its
 * element is created: one that runs after an `await` of an async component gets a unique id, but which one depends on
 * what is ready first.
 */
export function createRenderId(): string | undefined {
	const ids = getActiveRenderIds();
	return ids && `${resolvePrefix(ids)}_ssr${ids.path}${ids.next++}`;
}

/**
 * Runs `render` as part of the render `idPrefix` names, so what it creates before it calls `renderToString(...)`, such
 * as a component instance, shares its ids.
 */
export function withRenderIds<T>(idPrefix: string | undefined, render: () => T): T {
	const active = getActiveSsrRenderContext();
	const renderIds = getActiveRenderIds(idPrefix) ?? createRenderIds(idPrefix);
	return withActiveSsrRenderContext({ ...active, hydrate: active?.hydrate ?? false, renderIds }, render);
}
