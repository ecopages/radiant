import { getLoadingProps } from '../loading.ts';
import type { JsxRenderable } from '../types/index.ts';
import { ignoreRejections } from './ignore-rejections.ts';
import { forkRenderIds } from './render-ids.ts';
import { serializeRenderable, type SerializeRenderableOptions } from './serialize-renderable.ts';
import { getActiveSsrRenderContext, withActiveSsrRenderContext } from './ssr-render-scope.ts';

/** HTML with a token for each piece of async content in it, and what each token stands for. */
export type AsyncHtml = {
	html: string;
	holes: Map<string, AsyncHole>;
};

export type AsyncBoundary = {
	content: Promise<AsyncHtml>;
	/** Rendered with the boundary, and absent in a render that waits for everything. */
	fallback?: string;
	/** Renders the error view in the scope of the boundary. Resolves to `undefined` when there is none. */
	renderError: () => Promise<string | undefined>;
};

export type AsyncHole = Promise<AsyncHtml> | AsyncBoundary;

/** Collects the async content one serialization pass meets. */
export type AsyncContentCollector = {
	/** Random per render, so markup from `unsafeHtml` cannot contain a token. */
	tokenPrefix: string;
	rendersFallbacks: boolean;
	nextToken: { index: number };
	holes: Map<string, AsyncHole>;
};

/**
 * Serializes with `serialize` and collects the async content it meets.
 *
 * @remarks Async content is rendered in a promise reaction registered while its surroundings serialize, so it keeps
 * every `AsyncLocalStorage` value of that place: this package's render scope with its context providers, and the
 * caller's own.
 */
export function collectAsyncHtml(settings: Omit<AsyncContentCollector, 'holes'>, serialize: () => string): AsyncHtml {
	const holes = new Map<string, AsyncHole>();
	const scope = getActiveSsrRenderContext();
	const html = withActiveSsrRenderContext(
		{ ...scope, hydrate: scope?.hydrate ?? false, asyncContent: { ...settings, holes } },
		serialize,
	);

	return { html, holes };
}

/** Serializes a whole view. When that fails, the promises left in the view are ignored. */
export function serializeView(value: JsxRenderable, options: SerializeRenderableOptions): string {
	try {
		return serializeRenderable(value, options);
	} catch (error) {
		ignoreRejections(value, true);
		throw error;
	}
}

/**
 * Writes a token for a promise or a `Loading` element, and records what replaces it.
 *
 * @remarks The token is an element, because it must survive a custom element that parses its children and writes them
 * out again.
 */
export function serializeAsyncContent(value: JsxRenderable, options: SerializeRenderableOptions): string {
	const collector = getActiveSsrRenderContext()?.asyncContent;
	if (!collector || options.inTextContent) ignoreRejections(value, true);

	if (!collector) {
		throw new TypeError(
			"Async content needs renderToStream or renderToStringAsync, and cannot be used in a custom element's own render().",
		);
	}

	if (options.inTextContent) {
		throw new TypeError(
			'Async content cannot be the text of an element such as <title>, <textarea>, <style> or <script>. Await it in an async component instead.',
		);
	}

	const contentOptions: SerializeRenderableOptions = {
		...options,
		hydrationBindingState: options.hydrationBindingState && { nextBindingIndex: 0 },
	};
	const inContentIds = forkRenderIds();
	const render = (content: JsxRenderable): AsyncHtml =>
		inContentIds(() => collectAsyncHtml(collector, () => serializeView(content, contentOptions)));
	const token = `${collector.tokenPrefix}${collector.nextToken.index++}`;
	const loading = getLoadingProps(value);

	if (!loading) {
		collector.holes.set(token, handled(Promise.resolve(value as unknown as Promise<JsxRenderable>).then(render)));
		return createToken(token);
	}

	if (options.foreignContent) {
		throw new TypeError(`<Loading> cannot be used inside <${options.foreignContent}>. Put it around that element.`);
	}

	ignoreRejections(loading.fallback, false);
	ignoreRejections(loading.error, false);

	const renderSync = (content: JsxRenderable): string => {
		const scope = getActiveSsrRenderContext();
		return withActiveSsrRenderContext({ ...scope, hydrate: scope?.hydrate ?? false, asyncContent: undefined }, () =>
			serializeRenderable(content, contentOptions),
		);
	};

	const inFallbackIds = forkRenderIds();
	const inErrorIds = forkRenderIds();
	let startErrorView!: () => void;
	const errorHtml = new Promise<void>((resolve) => (startErrorView = resolve)).then(() =>
		loading.error === undefined ? undefined : inErrorIds(() => renderSync(loading.error)),
	);

	collector.holes.set(token, {
		content: handled(new Promise((resolve) => resolve(render(loading.children)))),
		fallback: collector.rendersFallbacks ? inFallbackIds(() => renderSync(loading.fallback)) : undefined,
		renderError: () => {
			startErrorView();
			return errorHtml;
		},
	});

	return createToken(token);
}

function createToken(token: string): string {
	return `<template data-jsx-async="${token}"></template>`;
}

/** Replaces every token of `content` that is still in its HTML, in one pass. */
export function replaceTokens(content: AsyncHtml, replace: (hole: AsyncHole) => string): string {
	return content.html.replace(/<template data-jsx-async="([^"]+)"><\/template>/g, (markup, token: string) => {
		const hole = content.holes.get(token);
		return hole ? replace(hole) : markup;
	});
}

/** @remarks Content that a custom element drops is never awaited, so its failure must not end the process. */
function handled<T>(promise: Promise<T>): Promise<T> {
	promise.catch(() => undefined);
	return promise;
}
