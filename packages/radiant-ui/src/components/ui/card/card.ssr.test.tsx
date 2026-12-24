import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiCard, RuiCardTitle } from './card';

describe('RuiCard SSR', () => {
	it('renders the chosen element, heading level and variant', () => {
		const html = renderToString(
			<RuiCard as="article" variant="filled" id="plan">
				<RuiCardTitle as="h2">Plan</RuiCardTitle>
			</RuiCard>,
		);

		expect(html).toMatch(/^<article[^>]*id="plan"/);
		expect(html).toContain('rui-card--filled');
		expect(html).toMatch(/<h2[^>]*>Plan<\/h2>/);
	});
});
