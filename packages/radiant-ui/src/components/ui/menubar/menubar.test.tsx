import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RuiMenubar, type RuiMenubarChangeDetail } from './index';
import './menubar.css';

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

async function mountMenubar() {
	const container = mount(
		<>
			<RuiMenubar
				label="Application"
				items={[
					{ id: 'file', label: 'File', items: [{ value: 'new', label: 'New' }] },
					{ id: 'edit', label: 'Edit', items: [{ value: 'cut', label: 'Cut' }] },
					{ id: 'view', label: 'View' },
				]}
			/>
			<button id="outside" style="position: fixed; right: 0; bottom: 0">
				Outside
			</button>
		</>,
	);
	const tops = Array.from(
		container.querySelectorAll<HTMLElement>('[data-ref="menubar-root"] > [role="menuitem"]'),
	) as [HTMLElement, HTMLElement, HTMLElement];
	await vi.waitFor(() => expect(tops.map((top) => top.tabIndex)).toEqual([0, -1, -1]));
	const openMenus = () => container.querySelectorAll('[role="menu"]:not([hidden])');
	return { container, tops, openMenus };
}

describe('RuiMenubar', () => {
	it('reports the chosen item, closes and returns focus to its top item', async () => {
		const { container, tops, openMenus } = await mountMenubar();
		const details: RuiMenubarChangeDetail[] = [];
		container.addEventListener('rui-change', (event) => details.push((event as CustomEvent).detail));
		tops[1].focus();

		await userEvent.keyboard('{ArrowDown}{Enter}');
		expect(details).toEqual([{ value: 'cut' }]);
		expect(openMenus()).toHaveLength(0);
		expect(document.activeElement).toBe(tops[1]);
	});

	it('closes on a press outside', async () => {
		const { container, tops, openMenus } = await mountMenubar();
		await userEvent.click(tops[0]);
		expect(openMenus()).toHaveLength(1);

		await userEvent.click(container.querySelector('#outside')!);
		expect(openMenus()).toHaveLength(0);
		expect(tops[0].getAttribute('aria-expanded')).toBe('false');
	});

	it('moves to a top item by its first letter and wraps with the arrows', async () => {
		const { tops } = await mountMenubar();
		tops[0].focus();

		await userEvent.keyboard('v');
		expect(document.activeElement).toBe(tops[2]);
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(tops[0]);
		expect(tops.map((top) => top.tabIndex)).toEqual([0, -1, -1]);
	});
});
