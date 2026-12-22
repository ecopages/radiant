import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiCalendar } from './index';

describe('RuiCalendar SSR', () => {
	it('renders its month and the attributes it was given', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiCalendar value="2030-05-15" min="2030-05-10" locale="en-US" visibleMonths={2} />),
		);

		const host = html.match(/<rui-calendar[^>]*>/)?.[0] ?? '';
		expect(host).toContain('value="2030-05-15"');
		expect(host).toContain('min="2030-05-10"');
		expect(host).toContain('visible-months="2"');
		expect(html).toContain('May 2030');
		expect(html).toContain('June 2030');
		expect(html).toMatch(
			/data-iso="2030-05-15"[^>]*aria-selected="true"|aria-selected="true"[^>]*data-iso="2030-05-15"/,
		);
	});
});
