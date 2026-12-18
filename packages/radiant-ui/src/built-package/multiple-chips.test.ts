import { describe, expect, it, vi } from 'vitest';

const listbox = `<div role="listbox"><div role="option" data-value="cat">Cat</div></div>`;
const chips = `<div data-tag-group></div>`;

/**
 * Imports the built package (`dist/`), where the code that paints the chips of a select or combobox is a separate
 * chunk that loads on demand.
 *
 * @remarks Run `pnpm run build:files` first; `test:all` does it through `build:storybook-deps`. The first case
 * fetches that chunk, which can outlast the default wait under the full suite, so the wait is longer.
 */
describe('chips of a multiple selection over built entries', () => {
	it.each([
		[
			'select',
			`<div data-select-trigger><span data-select-value>${chips}</span></div><div data-select-listbox>${listbox}</div>`,
		],
		[
			'combobox',
			`<span data-combobox-value>${chips}</span><input data-combobox-input /><div data-combobox-listbox>${listbox}</div>`,
		],
	])('paints the chips of a %s without a tag group element', async (control, markup) => {
		await import(`../../dist/components/ui/${control}/index.js`);

		const host = document.createElement('div');
		host.innerHTML = `<rui-${control} selection-mode="multiple" value="cat"><div data-ref="root">${markup}</div></rui-${control}>`;
		document.body.append(host);

		await vi.waitFor(
			() => expect(host.querySelector('[data-rui-managed-list] [data-tag]')?.textContent).toBe('Cat'),
			{ timeout: 4000 },
		);
		expect(customElements.get('rui-tag-group')).toBeUndefined();
		host.remove();
	});
});
