import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiRatingInput } from './rating-input';

describe('RuiRatingInput SSR', () => {
	it('checks the radio of the value, so a form sent before the script runs carries it', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiRatingInput name="score" value={4} label="Score" />),
		);
		const checked = html.match(/<input[^>]*\schecked[^>]*>/g);

		expect(checked).toHaveLength(1);
		expect(checked![0]).toContain('value="4"');
		expect(checked![0]).toContain('name="score"');
	});
});
