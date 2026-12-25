import '@ecopages/radiant/server/install-ssr-runtime';
import type { JsxRenderable } from '@ecopages/jsx';
import { renderToString, renderToStringAsync } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RuiCombobox } from '../components/ui/combobox';
import { renderedAt, viewsWithGeneratedIds } from './generated-ids.fixture';

const render = (view: () => JsxRenderable, idPrefix?: string) =>
	withRadiantServerCustomElementRenderBridge(() => renderToString(view(), { mode: 'hydrate', idPrefix }));

const idsOf = (html: string) => Array.from(html.matchAll(/\sid="([^"]*)"/g), ([, id]) => id);

const options = [{ value: 'rome', label: 'Rome' }];

describe('generated ids in server markup', () => {
	beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: renderedAt }));
	afterEach(() => vi.useRealTimers());

	it.each(Object.entries(viewsWithGeneratedIds))('are the same in each render of a %s', async (name, view) => {
		const html = render(view, 'page');

		expect(render(view, 'page')).toBe(html);
		const ids = idsOf(html);
		expect(new Set(ids).size).toBe(ids.length);
		expect(html).not.toMatch(/[0-9a-f]{32}/);
		if (html.includes('page_ssr')) {
			await expect(html).toMatchFileSnapshot(`./__snapshots__/generated-ids.hydration/${name}.html`);
		}
	});

	it('differ between the elements of a render, and between renders with their own prefix', () => {
		const view = () => (
			<div>
				<RuiCombobox label="From" options={options} />
				<RuiCombobox label="To" options={options} />
			</div>
		);

		const ids = [...idsOf(render(view, 'layout')), ...idsOf(render(view, 'page'))];

		expect(ids).toHaveLength(8);
		expect(new Set(ids).size).toBe(8);
	});

	it('differ between renders that were given no prefix', () => {
		const view = () => <RuiCombobox label="From" options={options} />;

		const ids = [...idsOf(render(view)), ...idsOf(render(view))];

		expect(ids).toHaveLength(4);
		expect(new Set(ids).size).toBe(4);
	});

	it('do not follow the order in which async content is ready, nor other renders at the same time', async () => {
		const Late = async ({ label, wait }: { label: string; wait: number }) => {
			await new Promise((resolve) => setTimeout(resolve, wait));
			return <RuiCombobox label={label} options={options} />;
		};
		const renderAsync = (first: number, second: number) =>
			withRadiantServerCustomElementRenderBridge(() =>
				renderToStringAsync(
					() => (
						<div>
							<Late label="From" wait={first} />
							<RuiCombobox label="Over" options={options} />
							<Late label="To" wait={second} />
						</div>
					),
					{ mode: 'hydrate', idPrefix: 'page' },
				),
			);

		const [html, reversed] = await Promise.all([renderAsync(0, 20), renderAsync(20, 0)]);

		expect(reversed).toBe(html);
		expect(new Set(idsOf(html)).size).toBe(6);
	});
});
