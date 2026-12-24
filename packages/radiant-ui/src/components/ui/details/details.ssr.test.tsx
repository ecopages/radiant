import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiDetails, RuiDetailsPanel, RuiDetailsSummary } from './details';

describe('RuiDetails SSR', () => {
	it('renders a native disclosure in the disclosure classes, with no custom element', () => {
		const html = renderToString(
			<RuiDetails open name="faq" id="shipping">
				<RuiDetailsSummary iconPosition="end">Shipping</RuiDetailsSummary>
				<RuiDetailsPanel>Two days.</RuiDetailsPanel>
			</RuiDetails>,
		);

		expect(html).toMatch(/^<details[^>]*class="rui-disclosure rui-disclosure--native"/);
		expect(html).toMatch(/^<details[^>]*name="faq"[^>]*>/);
		expect(html).toMatch(/^<details[^>]*open/);
		expect(html).toContain('<summary class="rui-disclosure__trigger rui-disclosure__trigger--icon-end"');
		expect(html).toContain('rui-disclosure__panel rui-disclosure__panel-inner');
		expect(html.indexOf('Shipping')).toBeLessThan(html.indexOf('data-disclosure-icon'));
		expect(html).not.toMatch(/<rui-/);
	});
});
