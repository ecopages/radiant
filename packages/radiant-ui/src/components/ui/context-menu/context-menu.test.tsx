import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../../styles/primitives.css';
import '../menu-button/menu-button.css';
import { RuiContextMenu, type RuiContextMenuElement } from './index';

const settled = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

describe('rui-context-menu', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(props: { disabled?: boolean } = {}) {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<>
				<RuiContextMenu
					{...props}
					label="File"
					items={[
						{ value: 'open', label: 'Open' },
						{ type: 'separator' },
						{ value: 'rename', label: 'Rename', disabled: true },
						{ value: 'share', label: 'Share', items: [{ value: 'mail', label: 'Mail' }] },
					]}
				>
					<button type="button" id="file" style="display: block; width: 200px; height: 80px; border: 0">
						notes.txt
					</button>
				</RuiContextMenu>
				<button type="button" id="outside">
					Outside
				</button>
			</>,
		);
		await settled();
		const host = container.querySelector<RuiContextMenuElement>('rui-context-menu')!;
		return {
			host,
			file: container.querySelector<HTMLElement>('#file')!,
			outside: container.querySelector<HTMLElement>('#outside')!,
			menu: host.querySelector<HTMLElement>('[role="menu"]')!,
			item: (value: string) => host.querySelector<HTMLElement>(`[data-value="${value}"]`)!,
		};
	}

	it('opens beside the pointer on a secondary click, in place of the browser menu', async () => {
		const { file, menu, item } = await mount();
		expect(menu.hidden).toBe(true);
		const native = vi.fn<(event: MouseEvent) => void>();
		document.addEventListener('contextmenu', native, { once: true });

		await userEvent.click(file, { button: 'right', position: { x: 40, y: 20 } });

		const press = native.mock.calls[0]![0];
		const rect = menu.getBoundingClientRect();
		expect(press.defaultPrevented).toBe(true);
		expect(menu.hidden).toBe(false);
		expect(rect.left).toBeCloseTo(press.clientX + 2, 0);
		expect(rect.top).toBeCloseTo(press.clientY, 0);
		expect(document.activeElement).toBe(item('open'));
	});

	it.each(['{ContextMenu}', '{Shift>}{F10}{/Shift}'])('opens under the focused element with %s', async (keys) => {
		const { file, menu, item } = await mount();
		file.focus();
		await userEvent.keyboard(keys);

		expect(menu.hidden).toBe(false);
		expect(menu.getBoundingClientRect().top).toBeCloseTo(file.getBoundingClientRect().bottom, 0);
		expect(document.activeElement).toBe(item('open'));
	});

	it('moves with the arrows past a disabled item, opens a submenu, and finds an item by typing', async () => {
		const { file, item } = await mount();
		file.focus();
		await userEvent.keyboard('{ContextMenu}{ArrowDown}');
		expect(document.activeElement).toBe(item('share'));
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(item('mail'));
		await userEvent.keyboard('{Escape}');
		expect(document.activeElement).toBe(item('share'));
		await userEvent.keyboard('o');
		expect(document.activeElement).toBe(item('open'));
	});

	it('returns focus when Escape closes it, and reports the close once', async () => {
		const { host, file, menu } = await mount();
		const closed = vi.fn();
		host.addEventListener('rui-close', closed);
		file.focus();
		await userEvent.keyboard('{ContextMenu}{Escape}');

		expect(menu.hidden).toBe(true);
		expect(document.activeElement).toBe(file);
		expect(closed).toHaveBeenCalledOnce();
	});

	it('reports the chosen value and what the menu was opened on', async () => {
		const { host, file, menu, item } = await mount();
		const changed = vi.fn();
		host.addEventListener('rui-change', (event) => changed((event as CustomEvent).detail));
		await userEvent.click(file, { button: 'right' });
		await userEvent.click(item('open'));

		expect(changed).toHaveBeenCalledExactlyOnceWith({ value: 'open', target: file });
		expect(menu.hidden).toBe(true);
	});

	it('closes when something else is pressed, the region included, and leaves focus there', async () => {
		const { file, menu, outside } = await mount();
		await userEvent.click(file, { button: 'right', position: { x: 10, y: 10 } });
		await userEvent.click(outside);
		expect(menu.hidden).toBe(true);
		expect(document.activeElement).toBe(outside);

		await userEvent.click(file, { button: 'right', position: { x: 10, y: 70 } });
		await userEvent.click(file, { position: { x: 4, y: 4 } });
		expect(menu.hidden).toBe(true);
	});

	it('opens on a held touch and not on a tap', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		try {
			const { file, menu } = await mount();
			const press = {
				bubbles: true,
				cancelable: true,
				pointerType: 'touch',
				isPrimary: true,
				clientX: 30,
				clientY: 30,
			};
			file.dispatchEvent(new PointerEvent('pointerdown', press));
			vi.advanceTimersByTime(200);
			file.dispatchEvent(new PointerEvent('pointerup', press));
			vi.advanceTimersByTime(1000);
			expect(menu.hidden).toBe(true);

			file.dispatchEvent(new PointerEvent('pointerdown', press));
			vi.advanceTimersByTime(500);
			expect(menu.hidden).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});

	it('leaves the browser menu alone while disabled', async () => {
		const { file, menu } = await mount({ disabled: true });
		const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
		file.dispatchEvent(event);

		expect(event.defaultPrevented).toBe(false);
		expect(menu.hidden).toBe(true);
	});

	it('lets an inner context menu answer for its own region', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiContextMenu items={[{ value: 'outer', label: 'Outer' }]}>
				<RuiContextMenu items={[{ value: 'inner', label: 'Inner' }]}>
					<button type="button">Row</button>
				</RuiContextMenu>
			</RuiContextMenu>,
		);
		await settled();
		await userEvent.click(container.querySelector('button:not([role])')!, { button: 'right' });

		const shown = [...container.querySelectorAll<HTMLElement>('[role="menu"]')].filter((menu) => !menu.hidden);
		expect(shown.map((menu) => menu.textContent)).toEqual(['Inner']);
	});
});
