import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiPopover } from './popover';

const trigger = <button type="button">Filters</button>;

describe('RuiPopover SSR', () => {
	it.each([
		['open', { open: true }],
		['a placement', { placement: 'bottom-start' as const }],
		['an external anchor', { anchor: '#elsewhere' }],
	])('renders with %s', (_name, props) => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiPopover trigger={trigger} {...props}>
					Body
				</RuiPopover>,
			),
		);

		expect(html).toContain('role="dialog"');
	});

	it('records the name it gave the dialog, so the browser host knows it is not authored', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiPopover trigger={trigger} placement="bottom-start">
					Body
				</RuiPopover>,
				{ mode: 'hydrate' },
			),
		);
		const surface = html.match(/<[^>]*role="dialog"[^>]*>/)?.[0];
		const id = surface?.match(/\saria-labelledby="([^"]+)"/)?.[1];

		expect(id).toBeDefined();
		expect(surface).toContain(`data-rui-popover-labelled-by="${id}"`);
	});
});
