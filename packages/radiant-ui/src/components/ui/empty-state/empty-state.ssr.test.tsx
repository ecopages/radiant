import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiEmptyState, RuiEmptyStateMedia, RuiEmptyStateTitle } from './empty-state';

describe('RuiEmptyState SSR', () => {
	it('hides its media from assistive technology and takes a heading level', () => {
		const html = renderToString(
			<RuiEmptyState bordered>
				<RuiEmptyStateMedia>
					<svg />
				</RuiEmptyStateMedia>
				<RuiEmptyStateTitle as="h2">No files</RuiEmptyStateTitle>
			</RuiEmptyState>,
		);

		expect(html).toContain('rui-empty-state--bordered');
		expect(html).toMatch(/<div[^>]*aria-hidden="true"[^>]*>\s*<svg/);
		expect(html).toMatch(/<h2[^>]*>No files<\/h2>/);
	});
});
