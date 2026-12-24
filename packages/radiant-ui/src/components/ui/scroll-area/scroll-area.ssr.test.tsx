import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiScrollArea } from './scroll-area';

describe('RuiScrollArea SSR', () => {
	it('renders a focusable, named region with no custom element', () => {
		const html = renderToString(
			<RuiScrollArea label="Changes" orientation="both">
				Text
			</RuiScrollArea>,
		);

		expect(html).toMatch(/role="region"/);
		expect(html).toMatch(/tabindex="0"/);
		expect(html).toMatch(/aria-label="Changes"/);
		expect(html).not.toContain('<rui-');
	});
});
