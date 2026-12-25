/** @jsxImportSource @ecopages/jsx */
import { AsyncLocalStorage } from 'node:async_hooks';
import { describe, expect, test, vi } from 'vitest';
import { Fragment, jsx, Loading, unsafeHtml, type JsxNodeLike, type JsxRenderable } from '@ecopages/jsx';
import {
	getActiveSsrScopeValue,
	renderReveal,
	renderServerLightDom,
	renderToStream,
	renderToString,
	renderToStringAsync,
	withActiveSsrScopeValue,
	withServerCustomElementRenderHook,
	type AsyncView,
	type StreamChunk,
} from '@ecopages/jsx/server';
import { computed, state } from '@ecopages/signals';

/** A value that a test resolves or rejects itself. */
function deferred() {
	let resolve!: (value: JsxRenderable) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<JsxRenderable>((onResolve, onReject) => {
		resolve = onResolve;
		reject = onReject;
	});
	const Content = () => promise;
	return { Content, resolve, reject };
}

const pending = (id: string, fallback: string) =>
	`<template id="${id}"></template>${fallback}<template id="/${id}"></template>`;

async function readAll(chunks: AsyncIterable<StreamChunk>): Promise<StreamChunk[]> {
	const all: StreamChunk[] = [];
	for await (const chunk of chunks) all.push(chunk);
	return all;
}

const Now = async ({ text }: { text: string }) => <b>{text}</b>;

describe('renderToStringAsync', () => {
	test('waits for async components, nested ones included, and writes no fallback', async () => {
		const Outer = async () => (
			<ul>
				<li>
					<Now text="a & b" />
				</li>
			</ul>
		);

		const html = await renderToStringAsync(() => (
			<main>
				<Outer />
				<Loading fallback={<i>wait</i>}>
					<Loading fallback="wait">
						<Now text="deep" />
					</Loading>
				</Loading>
			</main>
		));

		expect(html).toBe('<main><ul><li><b>a &amp; b</b></li></ul><b>deep</b></main>');
	});

	test('accepts an async view, and keyed async items in order', async () => {
		const html = await renderToStringAsync(async () => (
			<ol>
				{['x', 'y'].map((text) => (
					<Now key={text} text={text} />
				))}
			</ol>
		));

		expect(html).toBe('<ol><b>x</b><b>y</b></ol>');
	});

	test('writes content inside two keys', async () => {
		const html = await renderToStringAsync(() => (
			<main>{jsx(Fragment, { children: <Now key="inner" text="deep" /> }, 'outer')}</main>
		));

		expect(html).toBe('<main><b>deep</b></main>');
	});

	test('numbers the markers of async content on their own, so a sibling keeps its number', async () => {
		const Late = async () => <u class={'late'}>1</u>;
		const html = await renderToStringAsync(
			() => (
				<div class={'a'}>
					<Late />
					<b class={'b'}>2</b>
				</div>
			),
			{ mode: 'hydrate' },
		);

		expect(html).toContain('<u data-radiant-jsx-bind-0="attr:class" class="late">');
		expect(html).toContain('<b data-radiant-jsx-bind-1="attr:class" class="b">');
	});

	test('rejects with the original error, even when the boundary has an error view', async () => {
		const error = new Error('no reviews');
		const Broken = async (): Promise<JsxRenderable> => {
			throw error;
		};
		const view = () => (
			<Loading fallback="wait" error="failed">
				<Broken />
			</Loading>
		);

		await expect(renderToStringAsync(view)).rejects.toBe(error);
	});

	test('with onError, shows the error view or the fallback of failed content and renders the rest', async () => {
		const [first, second] = [new Error('first'), new Error('second')];
		const Broken = async ({ error }: { error: Error }): Promise<JsxRenderable> => {
			throw error;
		};
		const onError = vi.fn();
		const html = await renderToStringAsync(
			() => (
				<main>
					<Loading fallback="wait" error={<i>sorry</i>}>
						<Broken error={first} />
					</Loading>
					<Loading fallback="outer">
						<section>
							<Loading fallback={<i>inner</i>}>
								<Broken error={second} />
							</Loading>
						</section>
					</Loading>
					<Loading fallback="wait">
						<Now text="ok" />
					</Loading>
				</main>
			),
			{ onError },
		);

		expect(html).toBe('<main><i>sorry</i><section><i>inner</i></section><b>ok</b></main>');
		expect(onError.mock.calls).toEqual([
			[first, 'b0'],
			[second, 'b2'],
		]);
	});

	test('with onError, still rejects on an error outside a boundary', async () => {
		const error = new Error('broken page');
		const Broken = async (): Promise<JsxRenderable> => {
			throw error;
		};
		const onError = vi.fn();

		await expect(renderToStringAsync(() => <Broken />, { onError })).rejects.toBe(error);
		expect(onError).not.toHaveBeenCalled();
	});

	test('on abort with onError, counts pending content as failed and keeps the rest', async () => {
		const never = deferred();
		const reason = new Error('time limit');
		const controller = new AbortController();
		const onError = vi.fn();
		const html = renderToStringAsync(
			() => (
				<main>
					<Loading fallback="wait" error={<i>sorry</i>}>
						<never.Content />
					</Loading>
					<Loading fallback="still waiting">
						<never.Content />
					</Loading>
					<Loading fallback="wait">
						<Now text="ok" />
					</Loading>
				</main>
			),
			{ onError, signal: controller.signal },
		);
		await new Promise((resolve) => setTimeout(resolve));
		controller.abort(reason);

		expect(await html).toBe('<main><i>sorry</i>still waiting<b>ok</b></main>');
		expect(onError.mock.calls).toEqual([
			[reason, 'b0'],
			[reason, 'b1'],
		]);
	});

	test.each([undefined, vi.fn()])(
		'on abort, rejects while content outside a boundary is pending',
		async (onError) => {
			const never = deferred();
			const controller = new AbortController();
			const html = renderToStringAsync(() => <never.Content />, { onError, signal: controller.signal });
			controller.abort(new Error('time limit'));

			await expect(html).rejects.toThrow('time limit');
		},
	);

	test('rejects with the abort reason', async () => {
		const { Content } = deferred();
		const controller = new AbortController();
		const view = () => (
			<Loading fallback="wait" error="sorry">
				<Content />
			</Loading>
		);
		const html = renderToStringAsync(view, { signal: controller.signal });
		await new Promise((resolve) => setTimeout(resolve));
		controller.abort(new Error('gone'));

		await expect(html).rejects.toThrow('gone');
	});
});

describe('renderToStream', () => {
	test('sends the shell with fallbacks, then content in the order it becomes ready', async () => {
		const first = deferred();
		const second = deferred();
		const { shell, chunks } = renderToStream(() => (
			<main>
				<Loading fallback={<i>one</i>}>
					<first.Content />
				</Loading>
				<Loading fallback={<i>two</i>}>
					<second.Content />
				</Loading>
			</main>
		));

		expect(await shell).toBe(`<main>${pending('b0', '<i>one</i>')}${pending('b1', '<i>two</i>')}</main>`);

		const all = readAll(chunks);
		second.resolve(<p>2</p>);
		await new Promise((resolve) => setTimeout(resolve));
		first.resolve(<p>1</p>);

		expect(await all).toEqual([
			{ id: 'b1', html: '<p>2</p>' },
			{ id: 'b0', html: '<p>1</p>' },
		]);
	});

	test('writes content that needs no I/O into the shell', async () => {
		const { shell, chunks } = renderToStream(() => (
			<main>
				<Loading fallback="wait">
					<Now text="ready" />
				</Loading>
			</main>
		));

		expect(await shell).toBe('<main><b>ready</b></main>');
		expect(await readAll(chunks)).toEqual([]);
	});

	test('holds the shell for async content outside a boundary', async () => {
		const slow = deferred();
		const { shell } = renderToStream(() => (
			<main>
				<slow.Content />
			</main>
		));
		const settled = vi.fn();
		void shell.then(settled);
		await new Promise((resolve) => setTimeout(resolve, 5));
		expect(settled).not.toHaveBeenCalled();

		slow.resolve('done');
		expect(await shell).toBe('<main>done</main>');
	});

	test('sends nested content after the content that holds it, even when it is ready first', async () => {
		const outer = deferred();
		const inner = deferred();
		const { shell, chunks } = renderToStream(
			() => (
				<Loading fallback="outer…">
					<outer.Content />
				</Loading>
			),
			{ idPrefix: 'r1-' },
		);
		expect(await shell).toBe(pending('r1-b0', 'outer…'));

		const all = readAll(chunks);
		outer.resolve(
			<section>
				<Loading fallback="inner…">
					<inner.Content />
				</Loading>
			</section>,
		);
		await new Promise((resolve) => setTimeout(resolve));
		inner.resolve(<p>in</p>);

		expect(await all).toEqual([
			{ id: 'r1-b0', html: `<section>${pending('r1-b1', 'inner…')}</section>` },
			{ id: 'r1-b1', html: '<p>in</p>' },
		]);
	});

	test('keeps chunks that are ready before they are read', async () => {
		const late = deferred();
		const { shell, chunks } = renderToStream(() => (
			<Loading fallback="wait">
				<late.Content />
			</Loading>
		));
		await shell;
		late.resolve('late');
		await new Promise((resolve) => setTimeout(resolve, 5));

		expect(await readAll(chunks)).toEqual([{ id: 'b0', html: 'late' }]);
	});

	test('replaces the fallback of failed content with its error view, or leaves the fallback, and continues', async () => {
		const withView = deferred();
		const withoutView = deferred();
		const fine = deferred();
		const onError = vi.fn();
		const { shell, chunks } = renderToStream(
			() => (
				<main>
					<Loading fallback="1" error={<p>sorry</p>}>
						<withView.Content />
					</Loading>
					<Loading fallback="2">
						<withoutView.Content />
					</Loading>
					<Loading fallback="3">
						<fine.Content />
					</Loading>
				</main>
			),
			{ onError },
		);
		await shell;
		const [first, second] = [new Error('first'), new Error('second')];
		withView.reject(first);
		withoutView.reject(second);
		await new Promise((resolve) => setTimeout(resolve));
		fine.resolve('ok');

		expect(await readAll(chunks)).toEqual([
			{ id: 'b0', html: '<p>sorry</p>' },
			{ id: 'b2', html: 'ok' },
		]);
		expect(onError.mock.calls).toEqual([
			[first, 'b0'],
			[second, 'b1'],
		]);
	});

	test('rejects the shell with the original error and ends the chunks', async () => {
		const error = new Error('broken page');
		const Broken = async (): Promise<JsxRenderable> => {
			throw error;
		};
		const { shell, chunks } = renderToStream(() => <Broken />);

		await expect(shell).rejects.toBe(error);
		expect(await readAll(chunks)).toEqual([]);
	});

	test('on abort, sends the error views of pending content, reports each, and ends', async () => {
		const never = deferred();
		const outer = deferred();
		const reason = new Error('time limit');
		const controller = new AbortController();
		const onError = vi.fn();
		const { shell, chunks } = renderToStream(
			() => (
				<main>
					<Loading fallback="1" error={<i>sorry</i>}>
						<never.Content />
					</Loading>
					<Loading fallback="2">
						<never.Content />
					</Loading>
					<Loading fallback="3">
						<outer.Content />
					</Loading>
				</main>
			),
			{ onError, signal: controller.signal },
		);
		await shell;
		const all = readAll(chunks);
		outer.resolve(
			<Loading fallback="4" error="nested">
				<never.Content />
			</Loading>,
		);
		await new Promise((resolve) => setTimeout(resolve));
		controller.abort(reason);

		expect(await all).toEqual([
			{ id: 'b2', html: pending('b3', '4') },
			{ id: 'b0', html: '<i>sorry</i>' },
			{ id: 'b3', html: 'nested' },
		]);
		expect(onError.mock.calls).toEqual([
			[reason, 'b0'],
			[reason, 'b1'],
			[reason, 'b3'],
		]);
	});

	test('rejects the shell on abort while content outside a boundary is pending, and sends nothing', async () => {
		const never = deferred();
		const controller = new AbortController();
		const { shell, chunks } = renderToStream(() => <never.Content />, { signal: controller.signal });
		controller.abort(new Error('time limit'));

		await expect(shell).rejects.toThrow('time limit');
		expect(await readAll(chunks)).toEqual([]);
	});

	test('watches the signal for many boundaries without a listener warning', async () => {
		const warned = vi.fn();
		process.on('warning', warned);
		const never = deferred();
		const controller = new AbortController();
		const { shell, chunks } = renderToStream(
			() => (
				<ul>
					{Array.from({ length: 50 }, () => (
						<Loading fallback="wait">
							<never.Content />
						</Loading>
					))}
				</ul>
			),
			{ signal: controller.signal },
		);
		await shell;
		controller.abort();
		await readAll(chunks);
		await new Promise((resolve) => setTimeout(resolve));
		process.off('warning', warned);

		expect(warned).not.toHaveBeenCalled();
	});

	test('ends the chunks on abort while content is pending', async () => {
		const never = deferred();
		const controller = new AbortController();
		const { shell, chunks } = renderToStream(
			() => (
				<Loading fallback="wait">
					<never.Content />
				</Loading>
			),
			{ signal: controller.signal },
		);
		await shell;
		const all = readAll(chunks);
		controller.abort();

		expect(await all).toEqual([]);
	});

	test('renders late content and its error view in the scopes where the boundary was placed', async () => {
		const key = Symbol('theme');
		const caller = new AsyncLocalStorage<string>();
		const Scoped = () => <b>{`${caller.getStore()} ${getActiveSsrScopeValue<string>(key)}`}</b>;
		const late = deferred();
		const failing = deferred();
		const scoped: JsxRenderable = {
			nodeType: 1,
			get childNodes() {
				return [
					{ nodeType: 3, textContent: `${caller.getStore()} ${getActiveSsrScopeValue<string>(key)}` },
				] as const;
			},
		} as never;

		const { shell, chunks } = caller.run('request', () =>
			withActiveSsrScopeValue(key, 'dark', () =>
				renderToStream(() => (
					<main>
						<Loading fallback="1">
							<late.Content />
						</Loading>
						<Loading fallback="2" error={scoped}>
							<failing.Content />
						</Loading>
						<Scoped />
					</main>
				)),
			),
		);
		expect(await shell).toContain('<b>request dark</b>');
		late.resolve(scoped);
		failing.reject(new Error('x'));

		expect((await readAll(chunks)).map((chunk) => chunk.html)).toEqual(['request dark', 'request dark']);
	});
});

describe('a signal that has aborted before the render', () => {
	const signal = AbortSignal.abort(new Error('time limit'));
	const never = deferred();
	const Outer = async ({ children }: { children: JsxRenderable }) => <main>{children}</main>;

	test('renders content that needs no I/O, at any depth', async () => {
		const view = () => (
			<Outer>
				<Loading fallback="1">
					<Outer>
						<Loading fallback="2">
							<Now text="in" />
						</Loading>
					</Outer>
				</Loading>
			</Outer>
		);
		const html = '<main><main><b>in</b></main></main>';
		const { shell, chunks } = renderToStream(view, { signal });

		expect(await shell).toBe(html);
		expect(await readAll(chunks)).toEqual([]);
		expect(await renderToStringAsync(view, { signal })).toBe(html);
	});

	test('counts only the content still pending as failed', async () => {
		const view = () => (
			<Loading fallback="1" error="outer">
				<Outer>
					<Loading fallback="2" error="inner">
						<never.Content />
					</Loading>
				</Outer>
			</Loading>
		);
		const onError = vi.fn();
		const { shell, chunks } = renderToStream(view, { signal, onError });
		const page = await shell;
		const late = await readAll(chunks);

		expect(page.startsWith('<main>')).toBe(true);
		expect(`${page}${late.map((chunk) => chunk.html).join('')}`).toContain('inner');
		expect(onError.mock.calls).toEqual([[signal.reason, 'b1']]);
		expect(await renderToStringAsync(view, { signal, onError })).toBe('<main>inner</main>');
	});

	test('rejects while content outside a boundary is pending', async () => {
		const view = () => <never.Content />;

		await expect(renderToStream(view, { signal }).shell).rejects.toThrow('time limit');
		await expect(renderToStringAsync(view, { signal, onError: vi.fn() })).rejects.toThrow('time limit');
		await expect(
			renderToStringAsync(
				() => (
					<Loading fallback="1">
						<never.Content />
					</Loading>
				),
				{ signal },
			),
		).rejects.toThrow('time limit');
	});
});

test('an abort during the render wins over I/O that listens to the same signal', async () => {
	const reason = new Error('time limit');
	const Aware = async ({ signal }: { signal: AbortSignal }) =>
		new Promise<string>((resolve) => signal.addEventListener('abort', () => resolve('no reviews')));
	const abortSoon = () => {
		const controller = new AbortController();
		setTimeout(() => controller.abort(reason), 5);
		return controller.signal;
	};
	const view = (signal: AbortSignal) => () => (
		<Loading fallback="wait" error="sorry">
			<Aware signal={signal} />
		</Loading>
	);
	const first = abortSoon();
	await expect(renderToStringAsync(view(first), { signal: first })).rejects.toBe(reason);

	const second = abortSoon();
	const onError = vi.fn();
	const { shell, chunks } = renderToStream(view(second), { signal: second, onError });
	await shell;
	expect(await readAll(chunks)).toEqual([{ id: 'b0', html: 'sorry' }]);
	expect(onError.mock.calls).toEqual([[reason, 'b0']]);
});

test('reads an error view only when it is shown', async () => {
	let last = 'none';
	const read = vi.fn(() => last);
	const Failing = async () => {
		await new Promise((resolve) => setTimeout(resolve, 10));
		last = 'db down';
		throw new Error(last);
	};
	const view = (children: JsxRenderable) => (
		<Loading fallback="wait" error={computed(read) as unknown as JsxRenderable}>
			{children}
		</Loading>
	);
	await readAll(renderToStream(() => view('x')).chunks);
	expect(read).not.toHaveBeenCalled();

	const error = (function* () {
		yield `failed: ${last}`;
	})() as unknown as JsxRenderable;
	const { chunks } = renderToStream(() => (
		<Loading fallback="wait" error={error}>
			<Failing />
		</Loading>
	));
	expect((await readAll(chunks)).map((chunk) => chunk.html)).toEqual(['failed: db down']);
});

describe('promises that are never rendered', () => {
	const fail = () =>
		new Promise<string>((_, reject) => setTimeout(() => reject(new Error('late')))) as unknown as string;
	const broken = () => {
		throw new Error('broken');
	};
	const boundary = (children: JsxRenderable, fallback: JsxRenderable = '', error: JsxRenderable = '') => (
		<Loading fallback={fallback} error={error}>
			{children}
		</Loading>
	);
	const Holder = async () => <p>{fail()}</p>;
	const sync = (view: () => JsxRenderable) => async () => renderToString(view());
	const all = (view: AsyncView) => () => renderToStringAsync(view, { onError: () => undefined });
	const stream = (view: AsyncView) => async () => {
		const { shell, chunks } = renderToStream(view);
		await shell;
		await readAll(chunks);
	};

	test.each<[string, () => Promise<unknown>]>([
		['a root', sync(() => fail())],
		[
			'several children',
			sync(() => (
				<div>
					{fail()}
					<p>{fail()}</p>
				</div>
			)),
		],
		['a keyed list', sync(() => [1, 2].map((key) => <p key={key}>{fail()}</p>))],
		['a generator', sync(() => new Set([fail(), fail()]) as unknown as JsxRenderable)],
		['signals', sync(() => [state(fail()), state(fail())] as unknown as JsxRenderable)],
		[
			'attributes',
			sync(() => (
				<div id={fail()}>
					<p title={fail()} />
				</div>
			)),
		],
		['the content of a refused component', sync(() => <div>{<Holder />}</div>)],
		['the content of a component in an unused error view', stream(() => boundary('x', '', <Holder />))],
		[
			'a signal that reads a new promise each time',
			sync(() => ({ get: () => fail(), subscribe: () => () => undefined }) as unknown as JsxRenderable),
		],
		[
			'the view of a render hook',
			async () => {
				vi.stubGlobal('customElements', { get: () => class {} });
				const view = () =>
					(
						<p>
							{fail()}
							{fail()}
						</p>
					) as JsxNodeLike;
				try {
					return withServerCustomElementRenderHook(view, () => renderToString(jsx('x-host', {})));
				} finally {
					vi.unstubAllGlobals();
				}
			},
		],
		['light DOM', async () => renderServerLightDom([fail(), fail()], {} as Document)],
		['a boundary', sync(() => boundary(fail(), fail(), fail()))],
		['a sibling of a computed that throws', sync(() => [computed(broken), fail()] as unknown as JsxRenderable)],
		[
			'a title in an async render',
			all(() => (
				<div>
					<title>{fail()}</title>
					{fail()}
				</div>
			)),
		],
		[
			'content inside two keys',
			all(() => (
				<div>
					<title>{fail()}</title>
					{jsx(Fragment, { children: jsx(Fragment, { children: fail() }, 'inner') }, 'outer')}
				</div>
			)),
		],
		['a fallback that holds a boundary', stream(() => boundary('x', boundary(fail())))],
		['an unused error view', stream(() => boundary('x', '', <p>{fail()}</p>))],
		['an unused fallback', all(() => boundary('x', <p>{fail()}</p>))],
	])('do not end the process: %s', async (_, render) => {
		const unhandled = vi.fn();
		const listeners = process.listeners('unhandledRejection');
		process.removeAllListeners('unhandledRejection');
		process.on('unhandledRejection', unhandled);
		await render().catch(() => undefined);
		await new Promise((resolve) => setTimeout(resolve, 20));
		process.off('unhandledRejection', unhandled);
		for (const listener of listeners) process.on('unhandledRejection', listener);

		expect(unhandled).not.toHaveBeenCalled();
	});

	test('do not start a lazy thenable', () => {
		const then = vi.fn();
		expect(() => renderToString([fail(), { then }] as unknown as JsxRenderable)).toThrow('Async content');
		expect(then).not.toHaveBeenCalled();
	});
});

describe('async content where it cannot wait', () => {
	const late = () => Promise.resolve('k') as unknown as string;

	test.each<[string, AsyncView, string]>([
		['an attribute', () => <div id={late()} />, 'the "id" attribute'],
		['a class', () => <div class={late()} />, 'the "class" attribute'],
		['a boolean attribute', () => <div hidden={late() as never} />, 'the "hidden" attribute'],
		['a style element', () => <style>{late()}</style>, 'the text of an element'],
		['a title', () => <title>{late()}</title>, 'the text of an element'],
		[
			'a boundary inside svg',
			() => (
				<svg>
					<Loading fallback="">{late()}</Loading>
				</svg>
			),
			'<Loading> cannot be used inside <svg>',
		],
	])('rejects %s, naming it', async (_, view, message) => {
		await expect(renderToStringAsync(view)).rejects.toThrow(message);
	});

	test('rejects it in the synchronous render', () => {
		expect(() => renderToString(<Now text="a" />)).toThrow('Async content needs renderToStream');
		expect(() => renderToString(<Loading fallback="">a</Loading>)).toThrow('Async content needs renderToStream');
	});

	test('does not treat a token look-alike in trusted markup as content', async () => {
		const forged = '<template data-jsx-async="0"></template>';
		expect(await renderToStringAsync(() => <p>{unsafeHtml(forged)}</p>)).toBe(`<p>${forged}</p>`);
	});
});

test('renderReveal escapes the id and the nonce', () => {
	const { before, after } = renderReveal('a"</script>', { nonce: '"x' });

	expect(before).toBe('<template data-for="a&quot;&lt;/script&gt;">');
	expect(after).toContain('<script nonce="&quot;x">');
	expect(after.match(/<\/script>/g)).toHaveLength(1);
});
