import { getActiveSsrRenderContext, withActiveSsrRenderContext } from './ssr-render-scope.ts';

/** Where the ids of one server render, or of one piece of async content in it, are counted. */
export type RenderIds = {
	/** The caller's prefix for the render. A render that was given none has a random one from its first id on. */
	idPrefix: string | undefined;
	/** The numbers of the async content around this one, outermost first, each followed by `-`. */
	path: string;
	next: number;
};

const ID_PREFIX = /^[A-Za-z][A-Za-z0-9_-]*$/;

/**
 * The `idPrefix` a caller gave a render, or `undefined` when it is empty.
 *
 * @throws TypeError when an id that starts with it would need escaping in a selector, or would hold a space.
 */
export function parseIdPrefix(idPrefix: string | undefined): string | undefined {
	if (!idPrefix) return undefined;
	if (!ID_PREFIX.test(idPrefix)) {
		throw new TypeError(
			`The idPrefix ${JSON.stringify(idPrefix)} cannot start an id. Use a letter first, then letters, digits, "-" and "_".`,
		);
	}
	return idPrefix;
}

/** The ids of the active render, or those of a new one when there is none or `idPrefix` names another. */
export function resolveRenderIds(idPrefix: string | undefined): RenderIds {
	const prefix = parseIdPrefix(idPrefix);
	const active = getActiveRenderIds();
	return active && (prefix === undefined || active.idPrefix === prefix)
		? active
		: { idPrefix: prefix, path: '', next: 0 };
}

function getActiveRenderIds(): RenderIds | undefined {
	return getActiveSsrRenderContext()?.renderIds;
}

/** @remarks A random prefix starts with a letter, so its ids work in a selector as they are. */
function resolvePrefix(ids: RenderIds): string {
	return (ids.idPrefix ??= `r${crypto.randomUUID().replace(/-/g, '')}`);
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
 * For adapters that render a host themselves, as `renderComponent()` and `renderController()` of `@ecopages/radiant`
 * do: runs `render` as part of the render `idPrefix` names, so the host an adapter creates before it calls
 * `renderToString(...)` shares its ids.
 *
 * @remarks Everything else passes `idPrefix` to the render it starts.
 */
export function withRenderIds<T>(idPrefix: string | undefined, render: () => T): T {
	const active = getActiveSsrRenderContext();
	const renderIds = resolveRenderIds(idPrefix);
	return withActiveSsrRenderContext({ ...active, hydrate: active?.hydrate ?? false, renderIds }, render);
}
