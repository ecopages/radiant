/** @jsxImportSource @ecopages/jsx */
import { describe, expect, test } from 'vitest';
import { Loading, type JsxRenderable } from '@ecopages/jsx';
import {
	createRenderId,
	renderToStream,
	renderToString,
	renderToStringAsync,
	withRenderIds,
} from '@ecopages/jsx/server';
import { computed } from '@ecopages/signals';

/** Takes its id when the markup is written, as a custom element host does, not when the element is created. */
const Id = () => <i>{computed(() => createRenderId())}</i>;
const idsOf = (html: string) => Array.from(html.matchAll(/<i>([^<]*)<\/i>/g), ([, id]) => id);

/** Content that is ready after `wait` milliseconds, with an id in it. */
const Late = async ({ wait, children }: { wait: number; children?: JsxRenderable }) => {
	await new Promise((resolve) => setTimeout(resolve, wait));
	return (
		<b>
			<Id />
			{children}
		</b>
	);
};

describe('createRenderId', () => {
	test('gives no id outside a render', () => {
		expect(createRenderId()).toBeUndefined();
	});

	test('counts in one render, renders nested in it included', () => {
		const view = () =>
			withRenderIds('page', () => {
				const first = createRenderId();
				return [first, ...idsOf(renderToString(<Id />, { idPrefix: 'page' })), createRenderId()];
			});

		expect(view()).toEqual(['page_ssr0', 'page_ssr1', 'page_ssr2']);
		expect(view()).toEqual(view());
	});

	test('starts a count of its own in a nested render with another prefix', () => {
		const ids = withRenderIds('page', () => [
			createRenderId(),
			...idsOf(renderToString(<Id />, { idPrefix: 'aside' })),
			createRenderId(),
		]);

		expect(ids).toEqual(['page_ssr0', 'aside_ssr0', 'page_ssr1']);
	});

	test('gives other ids in each render without a prefix', () => {
		const render = () => withRenderIds(undefined, () => [createRenderId(), createRenderId()]);

		const ids = [...render(), ...render()];

		expect(new Set(ids).size).toBe(4);
		for (const id of ids) expect(id).toMatch(/^[a-z][0-9a-f]{32}_ssr[01]$/);
	});

	test('takes an empty prefix for none', () => {
		const render = () => idsOf(renderToString(<Id />, { idPrefix: '' }));

		expect(render()).not.toEqual(render());
		expect(withRenderIds('page', render)).toEqual(['page_ssr0']);
	});

	test.each(['/blog/post', '1st', '_page', 'a b', 'page:'])(
		'rejects the prefix %j where the render starts',
		async (idPrefix) => {
			const message = `idPrefix ${JSON.stringify(idPrefix)}`;
			const view = () => <p>Text</p>;

			expect(() => renderToString(view(), { idPrefix })).toThrow(message);
			expect(() => renderToStream(view, { idPrefix })).toThrow(message);
			expect(() => withRenderIds(idPrefix, view)).toThrow(message);
			await expect(renderToStringAsync(view, { idPrefix })).rejects.toThrow(message);
		},
	);

	test.each([
		[0, 20],
		[20, 0],
	])('gives async content the same ids whichever part is ready first (%i, %i)', async (first, second) => {
		const html = await renderToStringAsync(
			() => (
				<main>
					<Late wait={first}>
						<Late wait={first} />
					</Late>
					<Late wait={second} />
				</main>
			),
			{ idPrefix: 'page' },
		);

		expect(idsOf(html)).toEqual(['page_ssr0-0', 'page_ssr0-1-0', 'page_ssr1-0']);
	});

	test('keeps the ids of concurrent renders apart', async () => {
		const render = (idPrefix: string) =>
			renderToStringAsync(
				() => (
					<main>
						<Late wait={5} />
						<Late wait={0} />
					</main>
				),
				{ idPrefix },
			);

		const [page, aside] = await Promise.all([render('page'), render('aside')]);

		expect(idsOf(page)).toEqual(['page_ssr0-0', 'page_ssr1-0']);
		expect(idsOf(aside)).toEqual(['aside_ssr0-0', 'aside_ssr1-0']);
	});

	test('gives the fallback, the content and the error view of a Loading element their own ids', async () => {
		const Broken = async () => {
			await new Promise((resolve) => setTimeout(resolve, 5));
			throw new Error('down');
		};
		const { shell, chunks } = renderToStream(
			() => (
				<main>
					<Loading fallback={<Id />}>
						<Late wait={10} />
					</Loading>
					<Loading fallback={<Id />} error={<Id />}>
						<Broken />
					</Loading>
				</main>
			),
			{ idPrefix: 'page', onError: () => undefined },
		);

		const ids = idsOf(await shell);
		for await (const { html } of chunks) ids.push(...idsOf(html));

		expect(ids).toHaveLength(4);
		expect(new Set(ids).size).toBe(4);
	});
});
