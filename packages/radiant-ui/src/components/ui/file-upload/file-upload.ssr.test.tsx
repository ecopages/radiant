import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiFileUpload } from './file-upload';

describe('RuiFileUpload SSR', () => {
	it('renders a native input that works before the script', () => {
		const html = renderToString(
			<RuiFileUpload name="docs" multiple accept=".pdf" required>
				Drop files here
			</RuiFileUpload>,
		);
		const input = /<input[^>]*>/.exec(html)![0];

		expect(input).toContain('type="file"');
		expect(input).toContain('name="docs"');
		expect(input).toContain('accept=".pdf"');
		expect(input).toMatch(/\bmultiple\b/);
		expect(input).toMatch(/\brequired\b/);
		expect(html).toMatch(/<label[^>]*>[\s\S]*Drop files here[\s\S]*<\/label>/);
	});
});
