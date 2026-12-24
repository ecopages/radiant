import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { describedViews } from './option-description.fixture';

function attributeValues(html: string, marker: string, name: string): string[] {
	const tags = html.match(/<[a-z][^>]*>/g) ?? [];
	return tags
		.filter((tag) => tag.includes(marker))
		.map((tag) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? '');
}

describe('option descriptions SSR', () => {
	it.each(Object.entries(describedViews))(
		'serializes the descriptions of a %s and links them',
		async (name, view) => {
			const html = withRadiantServerCustomElementRenderBridge(() =>
				renderToString(view(), { mode: 'hydrate', idPrefix: 'page' }),
			);

			const ids = attributeValues(html, 'data-option-description', 'id');
			expect(ids).toEqual([
				expect.stringMatching(/^rui-option-description-page_ssr\d+$/),
				expect.stringMatching(/^rui-option-description-page_ssr\d+$/),
			]);
			expect(new Set(ids).size).toBe(2);
			expect(attributeValues(html, 'aria-describedby=', 'aria-describedby')).toEqual(ids);
			expect(html).toContain('One project');
			await expect(html).toMatchFileSnapshot(`./__snapshots__/option-description.hydration/${name}.html`);
		},
	);
});
