import { describe, expect, it, vi } from 'vitest';

/**
 * Imports the built package (`dist/`), where the code that paints the chips of a select is a separate chunk that
 * loads on demand.
 *
 * @remarks Run `pnpm run build:files` first; `test:all` does it through `build:storybook-deps`.
 */
describe('select chips over built entries', () => {
	it('paints the chips of a multiple selection without a tag group element', async () => {
		await import('../../dist/components/ui/select/index.js');

		const host = document.createElement('div');
		host.innerHTML = `<rui-select selection-mode="multiple" value="cat"><div data-ref="root"><div data-select-trigger><span data-select-value><div data-tag-group></div></span></div><div data-select-listbox><div role="listbox"><div role="option" data-value="cat">Cat</div></div></div></div></rui-select>`;
		document.body.append(host);

		await vi.waitFor(() =>
			expect(host.querySelector('[data-rui-managed-list] [data-tag]')?.textContent).toBe('Cat'),
		);
		expect(customElements.get('rui-tag-group')).toBeUndefined();
		host.remove();
	});
});
