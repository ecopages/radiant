import type { JsxNodeLike, JsxRenderable } from './types/index.ts';

const LOADING_BOUNDARY_SYMBOL: unique symbol = Symbol.for('@ecopages/jsx.loading-boundary') as never;

export type LoadingProps = {
	/** Shown until the content is ready. */
	fallback: JsxRenderable;
	/** Replaces the fallback when the content fails. Without it, the fallback stays. */
	error?: JsxRenderable;
	/** Content that may be async. */
	children: JsxRenderable;
};

/** The value a {@link Loading} element renders to, which the server renderer resolves. */
export type LoadingBoundary = JsxNodeLike & { readonly [LOADING_BOUNDARY_SYMBOL]: LoadingProps };

export function isPromise(value: unknown): value is Promise<JsxRenderable> {
	return typeof (value as Partial<Promise<JsxRenderable>> | null | undefined)?.then === 'function';
}

/**
 * Attaches a rejection handler to a native promise without waiting for it.
 *
 * @remarks The handler prevents an unhandled rejection when the value is rendered as content later, or dropped after
 * a render error. Any other thenable is left alone: it cannot reject unhandled before its `then` is called, and that
 * call can start its work, such as running a query, which awaiting it would then start again.
 */
export function ignorePromiseRejection(value: unknown): void {
	if (isPromiseObject(value)) {
		value.then(undefined, () => undefined);
	}
}

/**
 * Whether `value` is a native Promise from this or another realm, not an arbitrary thenable.
 *
 * @remarks `instanceof Promise` is false for a promise created in another realm, such as an iframe or a `vm` context.
 * Such a promise has that realm's `Promise.prototype` as its prototype, whose `then` is a built-in function. Only
 * property descriptors are read, so no getter of the value runs, and a thenable that only claims to be a promise,
 * through its `Symbol.toStringTag` or a `then` of its own, is not taken for one.
 */
export function isPromiseObject(value: unknown): value is Promise<unknown> {
	if (value instanceof Promise) return true;
	if (typeof value !== 'object' || value === null) return false;

	const prototype: object | null = Object.getPrototypeOf(value);
	if (prototype === null) return false;

	const tag = Object.getOwnPropertyDescriptor(prototype, Symbol.toStringTag);
	const then = Object.getOwnPropertyDescriptor(prototype, 'then');

	return (
		tag?.value === 'Promise' &&
		typeof then?.value === 'function' &&
		Function.prototype.toString.call(then.value).includes('[native code]')
	);
}

/** The props of a {@link Loading} element, or `undefined` for any other value. */
export function getLoadingProps(value: unknown): LoadingProps | undefined {
	return (value as Partial<LoadingBoundary> | null | undefined)?.[LOADING_BOUNDARY_SYMBOL];
}

/** Throws when `value` is async, naming the `position` that cannot wait for it. */
export function rejectAsyncContent(value: unknown, position: string): void {
	if (isPromise(value) || getLoadingProps(value)) {
		ignorePromiseRejection(value);
		throw new TypeError(`Async content cannot be used in ${position}. Await it in an async component instead.`);
	}
}

/**
 * Marks content that may arrive after the rest of the page.
 *
 * `renderToStream` sends `fallback` with the page and the content when it is ready. `renderToStringAsync` waits for
 * the content, and writes the fallback only when the content fails and the caller handles errors with `onError`.
 *
 * @remarks Server only. Rendering it in the browser, in the synchronous `renderToString`, or in a custom element's own
 * view throws: the browser renders those views again and would have no value to hydrate with.
 *
 * @example
 * ```tsx
 * <Loading fallback={<p>Loading reviews…</p>} error={<p>Reviews are unavailable</p>}>
 *   <Reviews id={id} />
 * </Loading>
 * ```
 */
export function Loading(props: LoadingProps): JsxRenderable {
	const boundary: LoadingBoundary = {
		[LOADING_BOUNDARY_SYMBOL]: props,
		nodeType: 1,
		get outerHTML(): string {
			throw new TypeError('<Loading> renders only on the server, with renderToStream or renderToStringAsync.');
		},
	};

	return boundary;
}
