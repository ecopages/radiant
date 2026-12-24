import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiKbd, RuiKbdGroup } from './kbd';

describe('RuiKbd SSR', () => {
	it('nests each key in the combination', () => {
		const html = renderToString(
			<RuiKbdGroup>
				<RuiKbd>Ctrl</RuiKbd>
				<RuiKbd>K</RuiKbd>
			</RuiKbdGroup>,
		);

		expect(html).toMatch(/^<kbd class="rui-kbd-group">/);
		expect(html.match(/<kbd class="rui-kbd">/g)).toHaveLength(2);
	});
});
