import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiTextarea } from './textarea';

describe('RuiTextarea SSR', () => {
	it.each([
		['Hello', 'Hello'],
		['<Hello> & goodbye', '&lt;Hello&gt; &amp; goodbye'],
		['\nHello', '\n\nHello'],
	])('writes the value %j as textarea content', (value, content) => {
		const html = renderToString(<RuiTextarea value={value} />);

		expect(html).not.toContain('value=');
		expect(html).toContain(`>${content}</textarea>`);
	});

	it('forwards native textarea attributes', () => {
		const html = renderToString(<RuiTextarea required maxlength={80} autocomplete="off" />);

		expect(html).toContain('required');
		expect(html).toContain('maxlength="80"');
		expect(html).toContain('autocomplete="off"');
	});
});
