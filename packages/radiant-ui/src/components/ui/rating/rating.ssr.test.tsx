import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiRating } from './rating';

const shown = (html: string) => html.match(/--rui-rating-value:\s*([\d.]+)/)?.[1];

describe('RuiRating SSR', () => {
	it('is one image with a text alternative, and no custom element', () => {
		const html = renderToString(<RuiRating value={3.6} />);

		expect(html).toMatch(/^<span[^>]*role="img"/);
		expect(html).toMatch(/aria-label="3.6 out of 5"/);
		expect(html).not.toMatch(/<rui-|<input|<script/);
	});

	it.each([
		[3.6, '3.5'],
		[3.8, '4'],
		[0.2, '0'],
		[7, '5'],
		[-1, '0'],
	])('shows %s as %s stars', (value, stars) => {
		expect(shown(renderToString(<RuiRating value={value} />))).toBe(stars);
	});

	it('takes its own text alternative', () => {
		expect(renderToString(<RuiRating value={8} max={10} label="8 su 10" />)).toContain('aria-label="8 su 10"');
	});
});
