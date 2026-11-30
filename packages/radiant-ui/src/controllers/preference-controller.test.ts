import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	PreferenceController,
	createPreferenceController,
	type PreferenceControllerConfig,
} from './preference-controller';

type Density = 'compact' | 'comfortable';

const KEY = 'test-density';

describe('PreferenceController', () => {
	const controllers: PreferenceController<Density>[] = [];

	afterEach(() => {
		controllers.splice(0).forEach((controller) => controller.destroy());
		localStorage.clear();
		document.documentElement.removeAttribute('data-density');
		vi.restoreAllMocks();
	});

	function mount(config: Partial<PreferenceControllerConfig<Density>> = {}) {
		const controller = new PreferenceController<Density>({
			values: ['compact', 'comfortable'],
			defaultValue: 'comfortable',
			storageKey: KEY,
			attribute: 'data-density',
			...config,
		});
		controllers.push(controller);
		controller.attach();
		return controller;
	}

	function saveFromAnotherTab(newValue: string | null): void {
		if (newValue === null) localStorage.removeItem(KEY);
		else localStorage.setItem(KEY, newValue);
		window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue, storageArea: localStorage }));
	}

	it('writes the default attribute when nothing is saved', () => {
		const controller = mount();
		expect(controller.get()).toBe('comfortable');
		expect(document.documentElement.getAttribute('data-density')).toBe('comfortable');
	});

	it('restores the saved value on attach', () => {
		localStorage.setItem(KEY, 'compact');
		const controller = mount();
		expect(controller.get()).toBe('compact');
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
	});

	it('falls back to the default for a saved value outside the list', () => {
		localStorage.setItem(KEY, 'huge');
		const controller = mount();
		expect(controller.get()).toBe('comfortable');
		expect(document.documentElement.getAttribute('data-density')).toBe('comfortable');
	});

	it('writes the attribute and storage on set, and reports the reason', () => {
		const onChange = vi.fn();
		const controller = mount({ onChange });
		expect(controller.set('compact', { reason: 'restore' })).toBe(true);
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
		expect(localStorage.getItem(KEY)).toBe('compact');
		expect(onChange).toHaveBeenCalledWith({ value: 'compact', previous: 'comfortable', reason: 'restore' });
	});

	it('applies without saving when save is false', () => {
		const controller = mount();
		controller.set('compact', { save: false });
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
		expect(localStorage.getItem(KEY)).toBeNull();
	});

	it('keeps the value when onChange returns false', () => {
		const controller = mount({ onChange: () => false });
		expect(controller.set('compact')).toBe(false);
		expect(controller.get()).toBe('comfortable');
		expect(localStorage.getItem(KEY)).toBeNull();
		expect(document.documentElement.getAttribute('data-density')).toBe('comfortable');
	});

	it('does not call onChange for the current value', () => {
		const onChange = vi.fn();
		const controller = mount({ onChange });
		expect(controller.set('comfortable')).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	it('follows a save from another tab and applies what storage holds now', () => {
		const onChange = vi.fn();
		const controller = mount({ onChange });
		saveFromAnotherTab('compact');
		expect(controller.get()).toBe('compact');
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
		expect(onChange).toHaveBeenCalledWith({ value: 'compact', previous: 'comfortable', reason: 'storage' });
		expect(onChange).toHaveBeenCalledOnce();
	});

	it('applies what storage holds, not the payload of a late event', () => {
		const controller = mount();
		localStorage.setItem(KEY, 'compact');
		window.dispatchEvent(
			new StorageEvent('storage', { key: KEY, newValue: 'comfortable', storageArea: localStorage }),
		);
		expect(controller.get()).toBe('compact');
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
	});

	it('falls back to the default when another tab saves an unknown value or clears storage', () => {
		const controller = mount();
		saveFromAnotherTab('compact');
		saveFromAnotherTab('huge');
		expect(controller.get()).toBe('comfortable');
		saveFromAnotherTab('compact');
		saveFromAnotherTab(null);
		expect(controller.get()).toBe('comfortable');
	});

	it('ignores a save under another key', () => {
		const controller = mount();
		window.dispatchEvent(
			new StorageEvent('storage', { key: 'other', newValue: 'compact', storageArea: localStorage }),
		);
		expect(controller.get()).toBe('comfortable');
	});

	it('keeps the value in memory when storage is blocked', () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new DOMException('blocked', 'SecurityError');
		});
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('blocked', 'SecurityError');
		});
		const controller = mount();
		expect(controller.set('compact')).toBe(true);
		expect(controller.get()).toBe('compact');
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
	});

	it('adopts a known value another controller on the page writes to the same target, without saving', async () => {
		const onChange = vi.fn();
		const header = mount();
		const drawer = mount({ onChange });
		header.set('compact');
		await vi.waitFor(() => expect(drawer.get()).toBe('compact'));
		expect(onChange).toHaveBeenCalledWith({ value: 'compact', previous: 'comfortable', reason: 'page' });
		expect(localStorage.getItem(KEY)).toBe('compact');
		const save = vi.spyOn(Storage.prototype, 'setItem');
		document.documentElement.setAttribute('data-density', 'comfortable');
		await vi.waitFor(() => expect(header.get()).toBe('comfortable'));
		expect(save).not.toHaveBeenCalled();
	});

	it('ignores a value outside the list written to its attribute', async () => {
		const controller = mount();
		controller.set('compact');
		document.documentElement.setAttribute('data-density', 'spacious');
		await new Promise((resolve) => setTimeout(resolve));
		expect(controller.get()).toBe('compact');
	});

	it('stops following the attribute on destroy', async () => {
		const controller = mount();
		controller.destroy();
		document.documentElement.setAttribute('data-density', 'compact');
		await new Promise((resolve) => setTimeout(resolve));
		expect(controller.get()).toBe('comfortable');
	});

	it('writes to the target the config names', () => {
		const target = document.createElement('section');
		const controller = mount({ getTarget: () => target });
		controller.set('compact');
		expect(target.getAttribute('data-density')).toBe('compact');
		expect(document.documentElement.hasAttribute('data-density')).toBe(false);
	});

	it('stops listening on destroy and leaves the attribute and saved value in place', () => {
		const controller = mount();
		controller.set('compact');
		controller.destroy();
		expect(localStorage.getItem(KEY)).toBe('compact');
		saveFromAnotherTab('comfortable');
		expect(controller.get()).toBe('compact');
		expect(document.documentElement.getAttribute('data-density')).toBe('compact');
		expect(controller.set('comfortable')).toBe(false);
	});

	it('attaches and detaches with its host', () => {
		const connected: (() => void)[] = [];
		const cleanup: (() => void)[] = [];
		const controller = createPreferenceController<Density>(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			{
				values: ['compact', 'comfortable'],
				defaultValue: 'comfortable',
				storageKey: KEY,
				attribute: 'data-density',
			},
		);
		controllers.push(controller);
		expect(document.documentElement.hasAttribute('data-density')).toBe(false);
		connected.forEach((callback) => callback());
		expect(document.documentElement.getAttribute('data-density')).toBe('comfortable');
		cleanup.forEach((callback) => callback());
		expect(controller.set('compact')).toBe(false);
	});
});
