import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp } from 'vitest/browser';
import { ColorSchemeController, type ColorSchemeControllerConfig } from './color-scheme-controller';

const KEY = 'rui-color-scheme';
const root = document.documentElement;

async function emulateSystem(value: 'light' | 'dark' | ''): Promise<void> {
	await cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
}

describe('ColorSchemeController', () => {
	const controllers: ColorSchemeController[] = [];

	beforeEach(async () => {
		await emulateSystem('light');
	});

	afterEach(async () => {
		controllers.splice(0).forEach((controller) => controller.destroy());
		localStorage.clear();
		root.removeAttribute('class');
		root.removeAttribute('style');
		root.removeAttribute('data-color-scheme');
		root.removeAttribute('data-theme');
		await emulateSystem('');
	});

	function mount(config: ColorSchemeControllerConfig = {}) {
		const controller = new ColorSchemeController(config);
		controllers.push(controller);
		controller.attach();
		return controller;
	}

	it('follows the system by default: color-scheme is light dark and the resolved class is set', async () => {
		await emulateSystem('dark');
		const controller = mount();
		expect(root.style.colorScheme).toBe('light dark');
		expect(root.getAttribute('data-color-scheme')).toBe('system');
		expect(root.classList.contains('dark')).toBe(true);
		expect(root.classList.contains('light')).toBe(false);
		expect(controller.get()).toEqual({ value: 'system', system: 'dark', resolved: 'dark' });
	});

	it('pins dark and saves it', () => {
		const controller = mount();
		controller.set('dark');
		expect(root.style.colorScheme).toBe('dark');
		expect(root.classList.contains('dark')).toBe(true);
		expect(root.classList.contains('light')).toBe(false);
		expect(root.getAttribute('data-color-scheme')).toBe('dark');
		expect(localStorage.getItem(KEY)).toBe('dark');
		expect(controller.get()).toEqual({ value: 'dark', system: 'light', resolved: 'dark' });
	});

	it('pins light on a dark system', async () => {
		await emulateSystem('dark');
		const controller = mount();
		controller.set('light');
		expect(root.style.colorScheme).toBe('light');
		expect(root.classList.contains('light')).toBe(true);
		expect(root.classList.contains('dark')).toBe(false);
		expect(controller.get()).toEqual({ value: 'light', system: 'dark', resolved: 'light' });
	});

	it('restores the saved choice on attach and ignores an unknown one', () => {
		localStorage.setItem(KEY, 'dark');
		expect(mount().get().value).toBe('dark');
		controllers.pop()!.destroy();
		localStorage.setItem(KEY, 'sepia');
		expect(mount().get().value).toBe('system');
	});

	it('follows a change of the system scheme while system is chosen', async () => {
		const controller = mount({ attribute: 'data-theme' });
		expect(root.getAttribute('data-theme')).toBe('light');
		await emulateSystem('dark');
		await vi.waitFor(() => expect(root.getAttribute('data-theme')).toBe('dark'));
		expect(root.classList.contains('dark')).toBe(true);
		expect(controller.get()).toEqual({ value: 'system', system: 'dark', resolved: 'dark' });
	});

	it('keeps a pinned scheme when the system changes', async () => {
		const controller = mount();
		controller.set('light');
		await emulateSystem('dark');
		await vi.waitFor(() => expect(controller.get().system).toBe('dark'));
		expect(root.style.colorScheme).toBe('light');
		expect(root.classList.contains('light')).toBe(true);
	});

	it('does not run apply for a system change while a scheme is pinned', async () => {
		const apply = vi.fn();
		const controller = mount({ apply });
		controller.set('light');
		apply.mockClear();
		await emulateSystem('dark');
		await vi.waitFor(() => expect(controller.get().system).toBe('dark'));
		expect(apply).not.toHaveBeenCalled();
	});

	it('follows another tab', () => {
		const controller = mount();
		localStorage.setItem(KEY, 'dark');
		window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'dark', storageArea: localStorage }));
		expect(controller.get().value).toBe('dark');
		expect(root.style.colorScheme).toBe('dark');
	});

	it('keeps two controllers on one page in step when the system changes', async () => {
		const header = mount();
		const drawer = mount();
		header.set('dark');
		await vi.waitFor(() => expect(drawer.get().value).toBe('dark'));
		await emulateSystem('dark');
		await vi.waitFor(() => expect(drawer.get().system).toBe('dark'));
		await emulateSystem('light');
		await vi.waitFor(() => expect(drawer.get().system).toBe('light'));
		expect(root.style.colorScheme).toBe('dark');
		expect(root.classList.contains('dark')).toBe(true);
		expect(root.classList.contains('light')).toBe(false);
	});

	it('marks with the classes, attribute and apply function the config names', () => {
		const apply = vi.fn();
		const controller = mount({ classes: { dark: 'is-dark', light: 'is-light' }, attribute: 'data-theme', apply });
		controller.set('dark');
		expect(root.classList.contains('is-dark')).toBe(true);
		expect(root.classList.contains('dark')).toBe(false);
		expect(root.getAttribute('data-theme')).toBe('dark');
		expect(apply).toHaveBeenLastCalledWith('dark', root);
	});

	it('writes no class when classes is false', () => {
		mount({ classes: false }).set('dark');
		expect(root.classList.contains('dark')).toBe(false);
		expect(root.style.colorScheme).toBe('dark');
	});

	it('writes to the target the config names and offers a change to onChange', () => {
		const target = document.createElement('section');
		const onChange = vi.fn().mockReturnValue(false);
		const controller = mount({ getTarget: () => target, onChange });
		expect(target.style.colorScheme).toBe('light dark');
		expect(controller.set('dark', { reason: 'user' })).toBe(false);
		expect(onChange).toHaveBeenCalledWith({ value: 'dark', previous: 'system', reason: 'user' });
		expect(target.style.colorScheme).toBe('light dark');
	});
});
