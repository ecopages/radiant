import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiContextMenu } from './context-menu';

describe('RuiContextMenu SSR', () => {
	it('renders the region and a closed, named menu', () => {
		const html = renderToString(
			<RuiContextMenu label="File" items={[{ value: 'open', label: 'Open' }]}>
				<p>notes.txt</p>
			</RuiContextMenu>,
		);

		expect(html).toMatch(/data-ref="region"[^>]*>\s*(<!--[^>]*-->)*<p>notes\.txt/);
		expect(html).toMatch(/<div[^>]*hidden[^>]*role="menu"|<div[^>]*role="menu"[^>]*hidden/);
		expect(html).toContain('aria-label="File"');
	});
});
