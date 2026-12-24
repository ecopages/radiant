import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiItem, RuiItemGroup, RuiItemTitle } from './item';

describe('RuiItem SSR', () => {
	it('renders a list of rows with no custom element', () => {
		const html = renderToString(
			<RuiItemGroup divided aria-label="Members">
				<RuiItem as="li" variant="outlined">
					<RuiItemTitle>Ada</RuiItemTitle>
				</RuiItem>
			</RuiItemGroup>,
		);

		expect(html).toMatch(/^<ul[^>]*role="list"/);
		expect(html).toMatch(/<li[^>]*rui-item--outlined/);
		expect(html).not.toContain('<rui-');
	});
});
