import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiInput } from './input';

describe('RuiInput SSR', () => {
	it('forwards host and native fields to the input', () => {
		const html = renderToString(
			<RuiInput
				id="email"
				name="email"
				title="Email"
				placeholder="you@example.com"
				aria-label="Email"
				data-state="ready"
			/>,
		);

		expect(html).toContain('id="email"');
		expect(html).toContain('name="email"');
		expect(html).toContain('title="Email"');
		expect(html).toContain('placeholder="you@example.com"');
		expect(html).toContain('aria-label="Email"');
		expect(html).toContain('data-state="ready"');
		expect(html).not.toContain('mask=');
	});

	it('does not serialize the view-only mask prop', () => {
		const html = renderToString(<RuiInput mask="{000}" value="1" />);

		expect(html).not.toContain('mask');
	});

	it('gives a mask of digits only the numeric keyboard, and keeps an authored inputmode', () => {
		expect(renderToString(<RuiInput mask="(000) 000-0000" />)).toContain('inputmode="numeric"');
		expect(renderToString(<RuiInput mask="aa-00" />)).not.toContain('inputmode');
		expect(renderToString(<RuiInput mask="000" inputmode="tel" />)).toContain('inputmode="tel"');
		expect(renderToString(<RuiInput />)).not.toContain('inputmode');
	});

	it('forwards native input attributes', () => {
		const html = renderToString(<RuiInput required autocomplete="email" pattern="[a-z]+" />);

		expect(html).toContain('required');
		expect(html).toContain('autocomplete="email"');
		expect(html).toContain('pattern="[a-z]+"');
	});
});
