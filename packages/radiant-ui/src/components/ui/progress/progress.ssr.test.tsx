import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiProgress } from './progress';

describe('RuiProgress SSR', () => {
	it('renders the value without a custom element', () => {
		const html = renderToString(<RuiProgress value={40} label="Uploading" />);

		expect(html).toContain('role="progressbar"');
		expect(html).toContain('aria-valuenow="40"');
		expect(html).toContain('--rui-progress-value: 0.4');
		expect(html).not.toContain('<rui-');
	});
});
