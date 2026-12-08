import { describe, expect, it, vi } from 'vitest';
import { FormStore } from './form-store';
import type { FormStateStore } from './form-state-store';
import { InjectedFormDriver } from './injected-form-driver';
import { OwnFormDriver } from './own-form-driver';

function injectedDriver(focusedPath: string | undefined) {
	const blur = vi.fn();
	const store: FormStateStore = {
		getValue: () => '',
		setValue() {},
		focus() {},
		getFocusedPath: () => focusedPath,
		blur,
		reportNative() {},
		getSnapshot: () => ({ values: {}, errors: {}, warnings: {} }),
		subscribe: () => () => {},
		reset() {},
		async validate() {
			return { outcome: 'passed' };
		},
	};
	const driver = new InjectedFormDriver(store);
	driver.register({ element: document.createElement('div'), name: 'a', getValue: () => '', setValue() {} });
	return { driver, blur };
}

describe('the driver blur gate', () => {
	it('blurs an injected store only while it holds the visit under the key', async () => {
		const held = injectedDriver('a');
		await held.driver.handleFieldBlur('a');
		expect(held.blur).toHaveBeenCalledWith('a');

		const dropped = injectedDriver(undefined);
		await dropped.driver.handleFieldBlur('a');
		expect(dropped.blur).not.toHaveBeenCalled();

		const elsewhere = injectedDriver('b');
		await elsewhere.driver.handleFieldBlur('a');
		expect(elsewhere.blur).not.toHaveBeenCalled();
	});

	it('does not blur when the write that syncs the value ended the visit', async () => {
		let focusedPath: string | undefined = 'a';
		const blur = vi.fn();
		const store: FormStateStore = {
			getValue: () => '',
			setValue() {
				focusedPath = undefined;
			},
			focus() {},
			getFocusedPath: () => focusedPath,
			blur,
			reportNative() {},
			getSnapshot: () => ({ values: {}, errors: {}, warnings: {} }),
			subscribe: () => () => {},
			reset() {},
			async validate() {
				return { outcome: 'passed' };
			},
		};
		const driver = new InjectedFormDriver(store);
		let value = '';
		driver.register({
			element: document.createElement('div'),
			name: 'a',
			getValue: () => value,
			setValue() {},
		});
		value = 'typed';

		await driver.handleFieldBlur('a');

		expect(blur).not.toHaveBeenCalled();
	});

	it('does not close a new visit at the same path that began during the write that synced the value', async () => {
		let focusedPath: string | undefined = 'a';
		const blur = vi.fn();
		let driver: InjectedFormDriver;
		const store: FormStateStore = {
			getValue: () => '',
			setValue() {
				focusedPath = undefined;
				driver.handleFieldFocus('a', 'user');
			},
			focus(path) {
				focusedPath = path;
			},
			getFocusedPath: () => focusedPath,
			blur,
			reportNative() {},
			getSnapshot: () => ({ values: {}, errors: {}, warnings: {} }),
			subscribe: () => () => {},
			reset() {},
			async validate() {
				return { outcome: 'passed' };
			},
		};
		driver = new InjectedFormDriver(store);
		let value = '';
		driver.register({
			element: document.createElement('div'),
			name: 'a',
			getValue: () => value,
			setValue() {},
		});
		driver.handleFieldFocus('a', 'user');
		value = 'typed';

		await driver.handleFieldBlur('a');

		expect(blur).not.toHaveBeenCalled();
		expect(focusedPath).toBe('a');
	});

	it('does not close the visit of another control that took the path during the write that synced the value', async () => {
		let focusedPath: string | undefined = 'a';
		const blur = vi.fn();
		let driver: InjectedFormDriver;
		let handleA: ReturnType<InjectedFormDriver['register']>;
		let handleB: ReturnType<InjectedFormDriver['register']>;
		const store: FormStateStore = {
			getValue: () => '',
			setValue() {
				focusedPath = undefined;
				handleA.rename('c');
				handleB.rename('a');
				driver.handleFieldFocus('a', 'user');
			},
			focus(path) {
				focusedPath = path;
			},
			getFocusedPath: () => focusedPath,
			blur,
			reportNative() {},
			getSnapshot: () => ({ values: {}, errors: {}, warnings: {} }),
			subscribe: () => () => {},
			reset() {},
			async validate() {
				return { outcome: 'passed' };
			},
		};
		driver = new InjectedFormDriver(store);
		let value = '';
		handleA = driver.register({
			element: document.createElement('div'),
			name: 'a',
			getValue: () => value,
			setValue() {},
		});
		handleB = driver.register({
			element: document.createElement('div'),
			name: 'b',
			getValue: () => '',
			setValue() {},
		});
		driver.handleFieldFocus('a', 'user');
		value = 'typed';

		await driver.handleFieldBlur('a');

		expect(blur).not.toHaveBeenCalled();
		expect(focusedPath).toBe('a');
	});

	it('marks a path of the built-in store touched only while the store holds the visit', async () => {
		const store = new FormStore();
		const driver = new OwnFormDriver(store);
		driver.register({ element: document.createElement('div'), name: 'a', getValue: () => '', setValue() {} });

		await driver.handleFieldBlur('a');
		expect(store.touched).toEqual({});

		store.focus('a', { source: 'user' });
		await driver.handleFieldBlur('a');
		expect(store.touched).toEqual({ a: true });
		expect(store.getFocusedPath()).toBeUndefined();
	});
});
