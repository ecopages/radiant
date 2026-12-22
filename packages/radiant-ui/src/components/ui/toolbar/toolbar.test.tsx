import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RuiButton } from '../button';
import { RuiToolbar } from './index';

const cleanups: Array<() => void> = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

function mount(content: JsxRenderable): HTMLElement {
	const container = document.createElement('div');
	document.body.append(container);
	const root = createRoot(container);
	cleanups.push(() => {
		root.unmount();
		container.remove();
	});
	root.render(content);
	return container;
}

async function mountToolbar() {
	const container = mount(
		<RuiToolbar label="Formatting">
			<RuiButton toggle>Bold</RuiButton>
			<RuiButton toggle disabled>
				Italic
			</RuiButton>
			<RuiButton toggle>Underline</RuiButton>
		</RuiToolbar>,
	);
	const buttons = Array.from(container.querySelectorAll('button')) as [
		HTMLButtonElement,
		HTMLButtonElement,
		HTMLButtonElement,
	];
	await vi.waitFor(() => expect(buttons[2].tabIndex).toBe(-1));
	return { container, buttons };
}

describe('RuiToolbar', () => {
	it('is a named toolbar with one tab stop, and arrows skip a disabled button', async () => {
		const { container, buttons } = await mountToolbar();
		const toolbar = container.querySelector('[role="toolbar"]')!;
		expect(toolbar.getAttribute('aria-label')).toBe('Formatting');
		expect(buttons[0].tabIndex).toBe(0);

		buttons[0].focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(buttons[2]);
		expect([buttons[0].tabIndex, buttons[2].tabIndex]).toEqual([-1, 0]);
	});
});
