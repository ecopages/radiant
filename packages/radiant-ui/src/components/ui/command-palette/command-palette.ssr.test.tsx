import '@ecopages/radiant/server/install-ssr-runtime';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import type { JsxRenderable } from '@ecopages/jsx';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiCommandPalette } from './command-palette.script';

function render(element: JsxRenderable): string {
	return withRadiantServerCustomElementRenderBridge(() => renderToString(element));
}

describe('RuiCommandPalette SSR', () => {
	it('renders the trigger with its name and the shortcut hint', () => {
		const html = render(<RuiCommandPalette label="Search the docs" />);

		expect(html).toContain('<rui-command-palette');
		expect(html).toContain('data-ref="trigger"');
		expect(html).toContain('aria-label="Search the docs"');
		expect(html).toContain('aria-haspopup="dialog"');
		expect(html).toContain('aria-keyshortcuts="Control+K Meta+K"');
		expect(html).toContain('Ctrl K');
	});

	it('renders no dialog markup until the palette is opened', () => {
		const html = render(<RuiCommandPalette />);

		expect(html).not.toContain('<rui-dialog');
		expect(html).not.toContain('role="combobox"');
		expect(html).not.toContain('role="listbox"');
	});

	it('leaves the shortcut hint and its key binding out when the shortcut is off', () => {
		const html = render(<RuiCommandPalette shortcut={false} />);

		expect(html).not.toContain('rui-command-palette__shortcut');
		expect(html).not.toContain('aria-keyshortcuts');
	});
});
