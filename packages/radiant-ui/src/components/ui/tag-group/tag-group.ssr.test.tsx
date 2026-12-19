import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiTag, RuiTagGroup } from './tag-group';

describe('RuiTag SSR', () => {
	it('disables the remove control of a disabled tag before hydration', () => {
		const html = renderToString(
			<RuiTag value="tamed" label="Tamed" disabled>
				Tamed
			</RuiTag>,
		);

		expect(html).toContain('aria-disabled="true"');
		expect(html).toMatch(/<button[^>]*data-tag-remove[^>]*disabled|<button[^>]*disabled[^>]*data-tag-remove/);
	});
});

describe('remove button names in server markup', () => {
	const tags = [{ value: 'a', label: 'Apple' }];
	const names = (html: string) =>
		Array.from(html.matchAll(/<button[^>]*aria-label="([^"]*)"[^>]*data-tag-remove/g), ([, name]) => name);

	it('follow `removeLabel`', () => {
		expect(names(renderToString(<RuiTagGroup tags={tags} removeLabel="Retirer {label}" />))).toEqual([
			'Retirer Apple',
		]);
		expect(names(renderToString(<RuiTagGroup embedded tags={tags} removeLabel="{label} entfernen" />))).toEqual([
			'Apple entfernen',
		]);
	});

	it('stay `Remove` without one', () => {
		expect(names(renderToString(<RuiTagGroup tags={tags} />))).toEqual(['Remove']);
	});
});
