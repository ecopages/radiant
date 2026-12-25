import type { JsxRenderable } from '../types/index.ts';
import { replaceTokens, type AsyncBoundary, type AsyncHtml } from './async-content.ts';
import { escapeAttribute } from './html-escape.ts';
import { parseIdPrefix } from './render-ids.ts';
import { renderAsyncView, type RenderToStringMode } from './server-render.ts';

/** Returns the JSX to render. Called inside the render, because components run when their element is created. */
export type AsyncView = () => JsxRenderable | Promise<JsxRenderable>;

export type AsyncRenderOptions = {
	/** Output mode, as in `renderToString`. */
	mode?: RenderToStringMode;
	/** Starts the ids of this render, as in `renderToString`. Give each render in one document its own. */
	idPrefix?: string;
	/**
	 * Stops the render, for example at a time limit or when the client disconnects.
	 *
	 * @remarks An abort before the content outside every `Loading` element is ready rejects with the abort reason. After
	 * that, each `Loading` element still waiting counts as failed, with that reason as its error. When the signal has
	 * aborted before the render, content that needs no I/O still renders.
	 */
	signal?: AbortSignal;
	/**
	 * Called for each error in a `Loading` element, with the element's id.
	 *
	 * @remarks `renderToStream` calls it before `chunks` ends. `renderToStringAsync` rejects on such an error unless this
	 * is given.
	 */
	onError?: (error: unknown, boundaryId: string) => void;
};

export type StreamOptions = AsyncRenderOptions;

/** Content of one `Loading` element that was not ready with the shell. */
export type StreamChunk = { id: string; html: string };

export type StreamResult = {
	/** The page, with fallbacks for content that is not ready. Rejects with the original error. */
	shell: Promise<string>;
	/**
	 * Late content, in the order it becomes ready. The content of a nested `Loading` always comes after the content
	 * that holds it. Ends when all of it was sent or when the shell fails. On abort it sends the `error` views of content
	 * that is still pending, then ends. Can be read once.
	 */
	chunks: AsyncIterable<StreamChunk>;
};

/** HTML whose promises are resolved. Only `Loading` elements are left in it. */
type SettledHtml = { content: AsyncHtml; inlined: Map<unknown, SettledHtml> };

type BoundaryOutcome =
	{ status: 'ready'; settled: SettledHtml } | { status: 'failed'; errors: unknown[]; errorHtml: string | undefined };

/** Waits for the promises in `content`, and for the promises in what they resolve to. */
async function settle(content: AsyncHtml): Promise<SettledHtml> {
	const pending: Promise<AsyncHtml>[] = [];
	replaceTokens(content, (hole) => {
		if (hole instanceof Promise) pending.push(hole);
		return '';
	});
	const inlined = new Map<unknown, SettledHtml>();
	await Promise.all(pending.map(async (hole) => inlined.set(hole, await settle(await hole))));
	return { content, inlined };
}

function writeSettled({ content, inlined }: SettledHtml, writeBoundary: (boundary: AsyncBoundary) => string): string {
	return replaceTokens(content, (hole) =>
		hole instanceof Promise ? writeSettled(inlined.get(hole) as SettledHtml, writeBoundary) : writeBoundary(hole),
	);
}

function listBoundaries(settled: SettledHtml): AsyncBoundary[] {
	const boundaries: AsyncBoundary[] = [];
	writeSettled(settled, (boundary) => {
		boundaries.push(boundary);
		return '';
	});
	return boundaries;
}

function createCollectorSettings(rendersFallbacks: boolean) {
	return { tokenPrefix: `${crypto.randomUUID()}-`, rendersFallbacks, nextToken: { index: 0 } };
}

/**
 * Resolves like `work`, or rejects with the abort reason if `signal` aborts first.
 *
 * @remarks Under a signal that has already aborted, `work` has one task to finish, so content that needs no I/O still
 * renders. An abort during `work` rejects at once: I/O that listens to the same signal would otherwise settle first and
 * hide the abort reason.
 */
function untilAborted<T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
	if (!signal) return work;

	return new Promise((resolve, reject) => {
		const abort = () => reject(signal.reason);
		if (signal.aborted) setTimeout(abort);
		else signal.addEventListener('abort', abort, { once: true });
		work.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
	});
}

/**
 * Renders a view and waits for all of its async content.
 *
 * @remarks The output has no ids or scripts of its own, so it suits a page cache, a static export or client navigation. By default
 * it rejects with the first error, also when a `Loading` element has an `error` view, so a failure is not cached as a
 * page. With `onError`, a failed `Loading` element shows its `error` view, or its fallback when there is none, and the
 * rest of the page renders: do not cache a result for which it ran. An error outside a `Loading` element always rejects.
 */
export function renderToStringAsync(view: AsyncView, options: AsyncRenderOptions = {}): Promise<string> {
	const { onError, signal } = options;
	const outcomes = new Map<AsyncBoundary, BoundaryOutcome>();
	let nextId = 0;

	const settleBoundaries = async (settled: SettledHtml): Promise<void> => {
		await Promise.all(
			listBoundaries(settled).map(async (boundary) => {
				const outcome = onError
					? await resolveBoundary(boundary, signal)
					: await untilAborted(resolveContent(boundary), signal);
				outcomes.set(boundary, outcome);
				if (outcome.status === 'ready') await settleBoundaries(outcome.settled);
			}),
		);
	};

	const write = (settled: SettledHtml): string =>
		writeSettled(settled, (boundary) => {
			const id = `b${nextId++}`;
			const outcome = outcomes.get(boundary) as BoundaryOutcome;
			if (outcome.status === 'ready') return write(outcome.settled);
			for (const error of outcome.errors) onError?.(error, id);
			return outcome.errorHtml ?? (boundary.fallback as string);
		});

	const render = async (): Promise<string> => {
		const settings = createCollectorSettings(onError !== undefined);
		const settled = await untilAborted(renderAsyncView(view, options, settings).then(settle), signal);
		await settleBoundaries(settled);
		return write(settled);
	};

	return render();
}

/**
 * Renders a view and sends each `Loading` element's content when it is ready.
 *
 * @remarks Async content outside a `Loading` element holds the shell. Content that needs no I/O is ready with the shell
 * and goes inline, without a fallback. When content fails, its `error` view replaces the fallback, or the fallback
 * stays when there is none, and other content continues.
 *
 * @example
 * ```tsx
 * const { shell, chunks } = renderToStream(() => <ProductPage id="42" />, { signal: request.signal });
 *
 * controller.enqueue(encoder.encode(await shell));
 * for await (const { id, html } of chunks) {
 *   const { before, after } = renderReveal(id, { nonce });
 *   controller.enqueue(encoder.encode(`${before}${html}${after}`));
 * }
 * ```
 */
export function renderToStream(view: AsyncView, options: StreamOptions = {}): StreamResult {
	const { onError, signal } = options;
	const idPrefix = parseIdPrefix(options.idPrefix) ?? '';
	const outcomes = new Map<AsyncBoundary, BoundaryOutcome>();
	const watched = new Map<AsyncBoundary, Promise<BoundaryOutcome>>();
	const ready: StreamChunk[] = [];
	let nextId = 0;
	let waiting = 0;
	let shellSettled = false;
	let wake: () => void = () => undefined;

	const watch = (boundary: AsyncBoundary): Promise<BoundaryOutcome> => {
		let outcome = watched.get(boundary);
		if (!outcome) {
			outcome = resolveBoundary(boundary, signal).then((result) => {
				outcomes.set(boundary, result);
				return result;
			});
			watched.set(boundary, outcome);
		}
		return outcome;
	};

	/** Starts every boundary in `settled`, and those in content that is ready already. */
	const watchReady = (settled: SettledHtml): void => {
		for (const boundary of listBoundaries(settled)) {
			void watch(boundary).then((outcome) => {
				if (outcome.status === 'ready') watchReady(outcome.settled);
			});
		}
	};

	const write = (settled: SettledHtml): string =>
		writeSettled(settled, (boundary) => {
			const id = `${idPrefix}b${nextId++}`;
			const outcome = outcomes.get(boundary);

			if (outcome) {
				return writeOutcome(outcome, id) ?? (boundary.fallback as string);
			}

			waiting += 1;
			void watch(boundary).then((result) => {
				waiting -= 1;
				try {
					const html = writeOutcome(result, id);
					if (html !== undefined) ready.push({ id, html });
				} finally {
					wake();
				}
			});

			return `<template id="${escapeAttribute(id)}"></template>${boundary.fallback}<template id="/${escapeAttribute(id)}"></template>`;
		});

	const writeOutcome = (outcome: BoundaryOutcome, id: string): string | undefined => {
		if (outcome.status === 'ready') return write(outcome.settled);
		for (const error of outcome.errors) onError?.(error, id);
		return outcome.errorHtml;
	};

	const renderShell = async (): Promise<string> => {
		const settled = await untilAborted(
			renderAsyncView(view, options, createCollectorSettings(true)).then(settle),
			signal,
		);
		if (listBoundaries(settled).length > 0) {
			watchReady(settled);
			await new Promise((resolve) => setTimeout(resolve));
		}
		return write(settled);
	};

	const shell = renderShell();
	const finishShell = () => {
		shellSettled = true;
		wake();
	};
	shell.then(finishShell, finishShell);

	async function* readChunks(): AsyncGenerator<StreamChunk> {
		while (true) {
			const chunk = ready.shift();
			if (chunk) {
				yield chunk;
			} else if (shellSettled && waiting === 0) {
				return;
			} else {
				await new Promise<void>((resolve) => (wake = resolve));
			}
		}
	}

	return { shell, chunks: readChunks() };
}

async function resolveContent(boundary: AsyncBoundary): Promise<BoundaryOutcome> {
	return { status: 'ready', settled: await settle(await boundary.content) };
}

/** Never rejects: content that fails, or is still pending when `signal` aborts, gives a failed outcome. */
async function resolveBoundary(boundary: AsyncBoundary, signal: AbortSignal | undefined): Promise<BoundaryOutcome> {
	try {
		return await untilAborted(resolveContent(boundary), signal);
	} catch (error) {
		try {
			return { status: 'failed', errors: [error], errorHtml: await boundary.renderError() };
		} catch (errorViewError) {
			return { status: 'failed', errors: [error, errorViewError], errorHtml: undefined };
		}
	}
}
