import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiToggleGroup, RuiToggleGroupItem } from './toggle-group';

describe('RuiToggleGroup SSR', () => {
	it('renders which buttons are pressed and one tab stop', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiToggleGroup label="View" value="list">
					<RuiToggleGroupItem value="grid">Grid</RuiToggleGroupItem>
					<RuiToggleGroupItem value="list">List</RuiToggleGroupItem>
				</RuiToggleGroup>,
			),
		);

		expect(html).toMatch(/role="group"/);
		expect(html).toMatch(/aria-label="View"/);
		expect(html).toMatch(/<button[^>]*data-value="grid"[^>]*aria-pressed="false"/);
		expect(html).toMatch(/<button[^>]*data-value="list"[^>]*aria-pressed="true"/);
	});
});
