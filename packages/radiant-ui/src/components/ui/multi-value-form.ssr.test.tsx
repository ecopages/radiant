import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiCombobox, RuiComboboxElement } from './combobox';
import { RuiListbox, RuiListboxElement } from './listbox';
import { RuiSelect, RuiSelectElement } from './select';
import { RuiTagGroup, RuiTagGroupElement } from './tag-group';

describe('multi-value form controls in server markup', () => {
	it.each([
		['rui-select', RuiSelectElement, <RuiSelect name="topics" value={['news', 'travel']} />],
		['rui-combobox', RuiComboboxElement, <RuiCombobox name="topics" value={['news', 'travel']} />],
		['rui-listbox', RuiListboxElement, <RuiListbox name="topics" value={['news', 'travel']} />],
		['rui-tag-group', RuiTagGroupElement, <RuiTagGroup name="topics" value={['news', 'travel']} />],
	])('%s registers for form association and preserves server attributes', (tag, Host, view) => {
		const html = withRadiantServerCustomElementRenderBridge(() => renderToString(view));
		const markup = html.match(new RegExp(`<${tag}[^>]*>`))?.[0];
		expect(markup).toContain('name="topics"');
		expect(markup).toContain('value="news,travel"');
		expect(Reflect.get(Host, 'formAssociated')).toBe(true);
	});
});
