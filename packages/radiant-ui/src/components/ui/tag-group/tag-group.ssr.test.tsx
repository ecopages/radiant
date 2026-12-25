import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiCombobox } from '../combobox/combobox';
import { RuiSelect } from '../select/select';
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

	it('name the chip without one', () => {
		expect(names(renderToString(<RuiTagGroup tags={tags} />))).toEqual(['Remove Apple']);
		expect(names(renderToString(<RuiTag value="a">Apple</RuiTag>))).toEqual(['Remove Apple']);
		expect(names(renderToString(<RuiTag value="a" />))).toEqual(['Remove']);
	});

	it.each([
		['select', RuiSelect],
		['combobox', RuiCombobox],
	])('name the chip of a multiple %s without one', (_, View) => {
		const options = [{ value: 'a', label: 'Apple' }];

		expect(names(renderToString(<View selectionMode="multiple" value="a" options={options} />))).toEqual([
			'Remove Apple',
		]);
	});
});

it('renders a reorderable group with its live regions', () => {
	const html = withRadiantServerCustomElementRenderBridge(() =>
		renderToString(<RuiTagGroup reorderable tags={[{ value: 'a', label: 'Apple' }]} />),
	);

	expect(html).toMatch(/^<rui-tag-group[^>]* reorderable/);
	expect(html).toMatch(/<span[^>]*aria-live="polite"[^>]*><\/span><span[^>]*aria-live="assertive"[^>]*><\/span>/);
});
