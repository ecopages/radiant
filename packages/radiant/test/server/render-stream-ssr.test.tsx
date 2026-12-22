// @vitest-environment node
import '../../src/server/install-ssr-runtime';
import { Loading, type JsxRenderable } from '@ecopages/jsx';
import { renderToStream, renderToStringAsync, type StreamChunk } from '@ecopages/jsx/server';
import { beforeEach, describe, expect, test } from 'vitest';
import type { ContextProvider } from '../../src/context/context-provider';
import { createContext } from '../../src/context/create-context';
import { consumeContext } from '../../src/context/decorators/consume-context';
import { provideContext } from '../../src/context/decorators/provide-context';
import { RadiantElement } from '../../src/core/radiant-element';
import { customElement } from '../../src/decorators/custom-element';
import { withRadiantServerCustomElementRenderBridge } from '../../src/server/radiant-element-ssr';

declare global {
	interface HTMLElementTagNameMap {
		'stream-frame-test': StreamFrame;
		'stream-closed-test': StreamClosed;
		'stream-reader-test': StreamReader;
		'stream-async-view-test': StreamAsyncView;
	}
}

const theme = createContext<{ name: string }>(Symbol('stream-theme'));

@customElement('stream-frame-test')
class StreamFrame extends RadiantElement {
	@provideContext({ context: theme, initialValue: { name: 'dark' } }) theme!: ContextProvider<typeof theme>;

	override render() {
		return <section>{this.slotted}</section>;
	}
}

@customElement('stream-closed-test')
class StreamClosed extends RadiantElement {
	override render() {
		return <section>closed</section>;
	}
}

@customElement('stream-reader-test')
class StreamReader extends RadiantElement {
	@consumeContext(theme) theme!: ContextProvider<typeof theme>;

	override render() {
		return <em>{this.theme?.getContext().name ?? 'none'}</em>;
	}
}

@customElement('stream-async-view-test')
class StreamAsyncView extends RadiantElement {
	override render() {
		return (
			<Loading fallback="wait">
				<Late />
			</Loading>
		);
	}
}

let dataReady: Promise<void>;
let finishLoading: () => void;

beforeEach(() => {
	dataReady = new Promise((resolve) => (finishLoading = resolve));
});

const Late = async (): Promise<JsxRenderable> => {
	await dataReady;
	return <stream-reader-test />;
};

async function readAll(chunks: AsyncIterable<StreamChunk>): Promise<StreamChunk[]> {
	const all: StreamChunk[] = [];
	for await (const chunk of chunks) all.push(chunk);
	return all;
}

describe.each(['plain', 'hydrate'] as const)('async content in Radiant hosts, %s mode', (mode) => {
	test('reads the context of the host whose children hold it', async () => {
		finishLoading();
		const html = await withRadiantServerCustomElementRenderBridge(() =>
			renderToStringAsync(
				() => (
					<stream-frame-test>
						<Late />
					</stream-frame-test>
				),
				{ mode },
			),
		);

		expect(html).toContain('<em>dark</em>');
		expect(html).toContain('<section><!--radiant-slotted--><stream-reader-test');
		expect(html).not.toContain('data-jsx-async');
	});

	test('streams a boundary in host children, with that context', async () => {
		const { shell, chunks } = withRadiantServerCustomElementRenderBridge(() =>
			renderToStream(
				() => (
					<stream-frame-test>
						<Loading fallback={<i>wait</i>}>
							<Late />
						</Loading>
					</stream-frame-test>
				),
				{ mode },
			),
		);

		expect(await shell).toContain(
			'<section><!--radiant-slotted--><template id="b0"></template><i>wait</i><template id="/b0"></template><!--/radiant-slotted--></section>',
		);
		finishLoading();
		const [chunk] = await readAll(chunks);
		expect(chunk?.html).toContain('<em>dark</em>');
	});

	test('keeps a boundary in children the view does not place, in the inert template', async () => {
		const { shell, chunks } = withRadiantServerCustomElementRenderBridge(() =>
			renderToStream(
				() => (
					<stream-closed-test>
						<Loading fallback="wait">
							<Late />
						</Loading>
					</stream-closed-test>
				),
				{ mode },
			),
		);

		expect(await shell).toContain(
			'<template data-radiant-slotted><template id="b0"></template>wait<template id="/b0"></template></template>',
		);
		finishLoading();
		expect(await readAll(chunks)).toHaveLength(1);
	});

	test("rejects it in a host's own view", async () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToStringAsync(() => <stream-async-view-test />, { mode }),
		);

		await expect(html).rejects.toThrow("cannot be used in a custom element's own render()");
	});
});
