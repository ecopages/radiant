import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { RuiForm } from './form';
import { RuiForm as RuiFormElement } from './form.script';
import { RuiField, RuiFieldError } from '../field';
import { RuiField as RuiFieldElement } from '../field/field.script';
import { RuiInput } from '../input';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from '../checkbox-group';
import { RuiCheckbox as RuiCheckboxScript } from '../checkbox/checkbox.script';
import { RuiCheckboxGroup as RuiCheckboxGroupScript } from '../checkbox-group/checkbox-group.script';
import { FormStore } from '@/lib/form/form-store';
import type { FormContextValue } from '@/lib/form/form-context';
import type { FormStateStoreSnapshot, FormStateStore } from '@/lib/form/form-state-store';

void RuiFormElement;
void RuiFieldElement;
void RuiCheckboxScript;
void RuiCheckboxGroupScript;

async function flushRender(): Promise<void> {
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			requestAnimationFrame(() => resolve());
		});
	});
}

async function settle(): Promise<void> {
	await flushRender();
	await new Promise((resolve) => setTimeout(resolve, 0));
}

const cleanup: Array<() => void> = [];

/** The control carries the name, so a rename is the control's alone: it writes the name and tells nobody. */
function renameControl(field: HTMLElement, name: string): void {
	(field.querySelector('input') as HTMLInputElement).name = name;
}

/** Focus leaving the control, the moment a field reads the name its control carries. */
function focusOut(field: HTMLElement): void {
	(field.querySelector('input') as HTMLInputElement).dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
}

/** Submits the form, the moment the form reads the names the controls carry. */
function submitForm(form: HTMLElement): void {
	(form.querySelector('form') as HTMLFormElement).requestSubmit();
}

afterEach(() => {
	for (const dispose of cleanup.splice(0)) {
		dispose();
	}
	vi.restoreAllMocks();
});

/** A host store that keeps every value, so only registration churn can make a value disappear. */
function createHostStore(): { store: FormStateStore; values: Record<string, unknown> } {
	const values: Record<string, unknown> = {};
	const listeners = new Set<() => void>();
	let snapshot: FormStateStoreSnapshot = { values: { ...values }, errors: {}, warnings: {} };
	const publish = () => {
		snapshot = { values: { ...values }, errors: snapshot.errors, warnings: {} };
		for (const listener of [...listeners]) listener();
	};
	const store: FormStateStore = {
		getValue: (path) => values[path],
		setValue(path, value) {
			values[path] = value;
			publish();
		},
		focus() {},
		blur() {},
		getFocusedPath: () => undefined,
		getSnapshot: () => snapshot,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		reset() {},
		async validate() {
			return { outcome: 'passed' };
		},
		reportNative() {},
	};
	return { store, values };
}

function renderForm(store: FormStateStore | undefined) {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(
		<RuiForm
			ref={(form) => (form && store ? form.connect(store) : undefined)}
			defaultValues={{ n: '', accepted: false, tags: [] }}
		>
			<RuiField rules={{ required: 'Required' }}>
				<RuiInput name="n" />
				<RuiFieldError />
			</RuiField>
			<RuiField>
				<RuiCheckbox name="accepted" />
			</RuiField>
			<RuiField>
				<RuiCheckboxGroup name="tags">
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
						<RuiCheckbox value="b" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>
		</RuiForm>,
	);
	cleanup.push(() => {
		root.unmount();
		host.remove();
	});
	return host;
}

describe('rui-field registration', () => {
	it('registers a built-in store field once, so its value never disappears', async () => {
		const seen: string[][] = [];
		const host = document.createElement('div');
		document.body.append(host);
		const form = document.createElement('rui-form') as RuiFormElement;
		const nativeForm = document.createElement('form');
		nativeForm.setAttribute('data-ref', 'form');
		nativeForm.noValidate = true;
		form.append(nativeForm);
		host.append(form);
		cleanup.push(() => host.remove());
		await customElements.whenDefined('rui-form');
		await flushRender();
		const context = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext();
		const store = context.store as FormStore;
		store.subscribe(() => seen.push(Object.keys(store.getValues()).sort()));

		for (const name of ['n', 'accepted']) {
			const field = document.createElement('rui-field') as RuiFieldElement;
			field.innerHTML = `<input data-rui-control type="text" name="${name}" />`;
			nativeForm.append(field);
		}
		await settle();

		const full = ['accepted', 'n'];
		for (const keys of seen) {
			expect(keys).toEqual(full);
		}
	});

	for (const [label, makeStore] of [
		['built-in', () => undefined],
		['injected', () => createHostStore().store],
	] as const) {
		it(`keeps one registration per text, checkbox and array field (${label} store)`, async () => {
			const host = renderForm(makeStore());
			const form = host.querySelector('rui-form') as RuiFormElement;
			const registers = vi.fn();
			const unregisters = vi.fn();
			const actions = (
				form as unknown as { formProvider: { getContext(): FormContextValue } }
			).formProvider.getContext().actions;
			const original = actions.register;
			actions.register = (registration) => {
				registers(registration.getName());
				const handle = original(registration);
				return {
					get name() {
						return handle.name;
					},
					change: () => handle.change(),
					focus: (source) => handle.focus(source),
					blur: () => handle.blur(),
					updateOptions: (options) => handle.updateOptions(options),
					refresh: () => handle.refresh(),
					unregister: () => {
						unregisters(registration.getName());
						handle.unregister();
					},
				};
			};
			await customElements.whenDefined('rui-field');
			await settle();
			form.querySelector('form')?.requestSubmit();
			await settle();

			expect(unregisters).not.toHaveBeenCalled();
			const names = registers.mock.calls.map(([name]) => name);
			expect(new Set(names).size).toBe(names.length);
		});
	}

	it('never shows a value missing from the built-in store across mount and an invalid submit', async () => {
		const host = renderForm(undefined);
		const form = host.querySelector('rui-form') as RuiFormElement;
		const seen: string[][] = [];
		await customElements.whenDefined('rui-field');
		await flushRender();
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;
		store.subscribe(() => seen.push(Object.keys(store.getValues()).sort()));

		form.querySelector('form')?.requestSubmit();
		await settle();

		expect(seen.length).toBeGreaterThan(0);
		for (const keys of seen) {
			expect(keys).toEqual(['accepted', 'n', 'tags']);
		}
	});

	it('registers a control that gets its name later, and warns once about a control that has none', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const host = document.createElement('div');
		document.body.append(host);
		const form = document.createElement('rui-form') as RuiFormElement;
		const nativeForm = document.createElement('form');
		nativeForm.setAttribute('data-ref', 'form');
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.innerHTML = '<input data-rui-control type="text" />';
		nativeForm.append(field);
		form.append(nativeForm);
		host.append(form);
		cleanup.push(() => host.remove());
		await customElements.whenDefined('rui-field');
		await settle();
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;

		expect(store.getRegisteredFieldNames()).toEqual([]);
		expect(warn.mock.calls.filter(([text]) => String(text).includes('has no name'))).toHaveLength(1);

		renameControl(field, 'late');
		focusOut(field);
		await settle();

		expect(store.getRegisteredFieldNames()).toEqual(['late']);
	});

	it('does not warn about an unnamed control in a field outside a form', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const host = document.createElement('div');
		document.body.append(host);
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.innerHTML = '<input data-rui-control type="text" />';
		host.append(field);
		cleanup.push(() => host.remove());
		await customElements.whenDefined('rui-field');
		await settle();

		expect(warn.mock.calls.filter(([text]) => String(text).includes('has no name'))).toHaveLength(0);
	});

	it('submits the values under the name a native input carries when the form submits, with nothing announced', async () => {
		const { form, field, input } = await mountRenamable(undefined);
		input.value = 'kept';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		const submitted: unknown[] = [];
		form.addEventListener('rui-submit', (event) => submitted.push((event as CustomEvent).detail.values));

		input.setAttribute('name', 'renamed');
		(form.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();

		expect(field.querySelector('input')).toBe(input);
		expect(submitted).toEqual([{ renamed: 'kept' }]);
	});

	it('validates a native input under the name it carries when the form submits', async () => {
		const { form, field, input } = await mountRenamable(undefined);
		field.rules = { required: 'Required' };
		await settle();
		const invalid: unknown[] = [];
		form.addEventListener('rui-invalid', (event) =>
			invalid.push(Object.keys((event as CustomEvent).detail.errors)),
		);

		input.setAttribute('name', 'renamed');
		(form.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();

		expect(invalid).toEqual([['renamed']]);
	});

	it('stops validating a control that lost its name at the next submission, with no sync from its field', async () => {
		const { form, field, input } = await mountRenamable(undefined);
		field.rules = { required: 'Required' };
		await settle();
		const outcomes: string[] = [];
		form.addEventListener('rui-submit', () => outcomes.push('submit'));
		form.addEventListener('rui-invalid', (event) =>
			outcomes.push(`invalid:${Object.keys((event as CustomEvent).detail.errors)}`),
		);

		input.removeAttribute('name');
		(form.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();

		expect(outcomes).toEqual(['submit']);
	});

	it('keys a registration through its handle by the name the field reads, with no rename from the field', async () => {
		const { form } = await mountRenamable(undefined);
		const context = form.formProvider.getContext();
		const store = context.store as FormStore;
		let current = 'a';
		const handle = context.actions.register({
			element: document.createElement('div'),
			getName: () => current,
			getValue: () => 'v',
			setValue: () => {},
		});

		current = 'b';
		handle.updateOptions({ defaultValue: 'x' });
		expect([handle.name, store.getRegisteredFieldNames().includes('b')]).toEqual(['b', true]);

		current = 'c';
		handle.change();
		expect([handle.name, store.getRegisteredFieldNames().includes('c')]).toEqual(['c', true]);

		current = '';
		handle.blur();
		expect([handle.name, store.getRegisteredFieldNames().includes('b')]).toEqual(['', false]);
	});

	it('resets to a default set after a rerender renamed the native input', async () => {
		const { form, field, input } = await mountRenamable(undefined);
		const store = form.formProvider.getContext().store as FormStore;

		input.setAttribute('name', 'renamed');
		field.defaultValue = 'fresh';
		await settle();
		store.reset();

		expect(store.getValue('renamed')).toBe('fresh');
	});

	it('binds a native input to the store path it names when the form submits an injected store', async () => {
		const host = createHostStore();
		host.values.old = 'was';
		host.values.renamed = 'there';
		const { form, input } = await mountRenamable(host.store);
		expect(input.value).toBe('was');

		input.setAttribute('name', 'renamed');
		(form.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();

		expect(input.value).toBe('there');
		expect(host.values.old).toBe('was');
	});

	it('keeps a keystroke typed after a store change that followed an unannounced rename', async () => {
		const host = createHostStore();
		host.values.old = 'was';
		host.values.renamed = 'there';
		const { input } = await mountRenamable(host.store);

		input.setAttribute('name', 'renamed');
		host.store.setValue('other', 'x');
		await settle();
		input.value = 'typed';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();

		expect([input.value, host.values.renamed]).toEqual(['typed', 'typed']);
	});

	it('binds a native input to the path it names before a submit handler runs', async () => {
		const host = createHostStore();
		host.values.old = 'was';
		host.values.renamed = 'there';
		const { form, input } = await mountRenamable(undefined);
		const seen: string[] = [];
		form.connect(host.store, { submitHandler: () => void seen.push(input.value) });
		await settle();

		input.setAttribute('name', 'renamed');
		submitForm(form);
		await settle();

		expect(seen).toEqual(['there']);
	});

	it('releases the registration when the control loses its name, and registers it again with a new one', async () => {
		const { form, field } = await mountRenamable(undefined);
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;
		expect(store.getRegisteredFieldNames()).toEqual(['old']);

		renameControl(field, '');
		focusOut(field);
		await settle();
		expect(store.getRegisteredFieldNames()).toEqual([]);

		renameControl(field, 'again');
		focusOut(field);
		await settle();
		expect(store.getRegisteredFieldNames()).toEqual(['again']);
	});

	it('moves a renamed field atomically in the built-in store', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const form = document.createElement('rui-form') as RuiFormElement;
		const nativeForm = document.createElement('form');
		nativeForm.setAttribute('data-ref', 'form');
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.innerHTML = '<input data-rui-control type="text" name="old" />';
		nativeForm.append(field);
		form.append(nativeForm);
		host.append(form);
		cleanup.push(() => host.remove());
		await customElements.whenDefined('rui-field');
		await settle();
		const input = field.querySelector('input') as HTMLInputElement;
		input.value = 'kept';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;
		const seen: Array<Record<string, unknown>> = [];
		store.subscribe(() => seen.push(store.getValues()));

		renameControl(field, 'renamed');
		submitForm(form);
		await settle();

		expect(seen.length).toBeGreaterThan(0);
		for (const values of seen) {
			expect(values).toEqual({ renamed: 'kept' });
		}
		expect(input.value).toBe('kept');
		expect(store.getRegisteredFieldNames()).toEqual(['renamed']);
	});

	it('removes the renamed registration when the renamed field is removed (built-in store)', async () => {
		const { form, field } = await mountRenamable(undefined);
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;

		renameControl(field, 'renamed');
		submitForm(form);
		await settle();
		field.remove();
		await settle();

		expect(store.getRegisteredFieldNames()).toEqual([]);
	});

	it('removes the renamed registration when a subscriber removes the field during the rename', async () => {
		const { form, field } = await mountRenamable(undefined);
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;
		store.subscribe(() => {
			if (store.getRegisteredFieldNames().includes('renamed')) {
				field.remove();
			}
		});

		renameControl(field, 'renamed');
		submitForm(form);
		await settle();

		expect(store.getRegisteredFieldNames()).toEqual([]);
	});

	it('rebinds a renamed field to the store path without writing a value, and removes it cleanly', async () => {
		const host = createHostStore();
		host.values.old = 'kept';
		host.values.renamed = 'there';
		const { form, field, input } = await mountRenamable(host.store);
		expect(input.value).toBe('kept');

		renameControl(field, 'renamed');
		submitForm(form);
		await settle();

		expect(input.value).toBe('there');
		expect(host.values.old).toBe('kept');

		input.value = 'edited';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		expect(host.values.renamed).toBe('edited');

		field.remove();
		await settle();
		input.value = 'after removal';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await settle();
		expect(host.values.renamed).toBe('edited');
	});
});

describe('built-in store with dotted field names', () => {
	it('seeds controls from a nested default tree and submits nested values', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ profile: { name: 'Ada' }, rows: [{ title: 'T' }] }}>
				<RuiField>
					<RuiInput name="profile.name" />
				</RuiField>
				<RuiField>
					<RuiInput name="rows.0.title" />
				</RuiField>
			</RuiForm>,
		);
		cleanup.push(() => {
			root.unmount();
			host.remove();
		});
		await customElements.whenDefined('rui-field');
		await settle();
		const inputs = Array.from(host.querySelectorAll('input'));
		expect(inputs.map((input) => input.value)).toEqual(['Ada', 'T']);
		const onSubmit = vi.fn();
		host.querySelector('rui-form')?.addEventListener('rui-submit', (event) =>
			onSubmit((event as CustomEvent).detail),
		);

		inputs[0].value = 'Grace';
		inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
		host.querySelector('form')?.requestSubmit();
		await settle();

		expect(onSubmit).toHaveBeenCalledWith({ values: { profile: { name: 'Grace' }, rows: [{ title: 'T' }] } });
	});
});

describe('object-valued props on form elements', () => {
	it('are property-only, so they never reach an attribute', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const form = document.createElement('rui-form') as RuiFormElement;
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.innerHTML = '<input data-rui-control type="text" name="a" />';
		field.rules = { required: 'Required' };
		field.defaultValue = { nested: true };
		form.defaultValues = { a: { nested: true } };
		form.resolver = async (values) => ({ values, errors: {} });
		form.append(field);
		host.append(form);
		cleanup.push(() => host.remove());
		await customElements.whenDefined('rui-field');
		await settle();

		expect(field.hasAttribute('rules')).toBe(false);
		expect(field.hasAttribute('default-value')).toBe(false);
		expect(form.hasAttribute('default-values')).toBe(false);
		expect(form.hasAttribute('resolver')).toBe(false);
		expect(form.hasAttribute('format-error')).toBe(false);
		field.setAttribute('rules', '{"required":"From attribute"}');
		field.setAttribute('default-value', '{"other":true}');
		form.setAttribute('default-values', '{"a":"x"}');
		form.setAttribute('resolver', 'nope');
		form.setAttribute('format-error', 'nope');
		await settle();
		expect(field.rules).toEqual({ required: 'Required' });
		expect(field.defaultValue).toEqual({ nested: true });
		expect(form.defaultValues).toEqual({ a: { nested: true } });
		expect(typeof form.resolver).toBe('function');
		expect(form.formatError ?? undefined).toBeUndefined();
	});
});

describe('presentational required', () => {
	async function mountRequired(store: FormStateStore | undefined, field: { required?: boolean; rules?: boolean }) {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm ref={(form) => (form && store ? form.connect(store) : undefined)}>
				<RuiField required={field.required} rules={field.rules ? { required: 'Required' } : undefined}>
					<RuiInput name="n" />
					<RuiFieldError />
				</RuiField>
			</RuiForm>,
		);
		cleanup.push(() => {
			root.unmount();
			host.remove();
		});
		await customElements.whenDefined('rui-field');
		await settle();
		return {
			host,
			field: host.querySelector('rui-field') as RuiFieldElement,
			input: host.querySelector('input') as HTMLInputElement,
		};
	}

	it('marks a field required without rules when the built-in store validates', async () => {
		const { host, field, input } = await mountRequired(undefined, { required: true });
		const onSubmit = vi.fn();
		host.querySelector('rui-form')?.addEventListener('rui-submit', onSubmit);

		expect(input.getAttribute('aria-required')).toBe('true');
		expect(field.hasAttribute('required')).toBe(true);
		host.querySelector('form')?.requestSubmit();
		await settle();
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('marks a field required with an injected store that owns validation', async () => {
		const { store } = createHostStore();
		const { input, field } = await mountRequired(store, { required: true });

		expect(input.getAttribute('aria-required')).toBe('true');
		expect(field.hasAttribute('required')).toBe(true);
	});

	it('lets a required rule imply the flag and validate as before', async () => {
		const { host, input } = await mountRequired(undefined, { rules: true });
		const onInvalid = vi.fn();
		host.querySelector('rui-form')?.addEventListener('rui-invalid', onInvalid);

		expect(input.getAttribute('aria-required')).toBe('true');
		host.querySelector('form')?.requestSubmit();
		await settle();
		expect(onInvalid).toHaveBeenCalledTimes(1);
	});

	it('is not required without the flag or a rule', async () => {
		const { input, field } = await mountRequired(undefined, {});

		expect(input.hasAttribute('aria-required')).toBe(false);
		expect(field.hasAttribute('required')).toBe(false);
	});
});

async function mountRenamable(store: FormStateStore | undefined) {
	const host = document.createElement('div');
	document.body.append(host);
	const form = document.createElement('rui-form') as RuiFormElement;
	if (store) {
		form.connect(store);
	}
	const nativeForm = document.createElement('form');
	nativeForm.setAttribute('data-ref', 'form');
	const field = document.createElement('rui-field') as RuiFieldElement;
	field.innerHTML = '<input data-rui-control type="text" name="old" />';
	nativeForm.append(field);
	form.append(nativeForm);
	host.append(form);
	cleanup.push(() => host.remove());
	await customElements.whenDefined('rui-field');
	await settle();
	return { form, field, input: field.querySelector('input') as HTMLInputElement };
}

describe('rui-field label wiring with a nested field', () => {
	it('points the label of a nested field at its own control, not at the control of an outer headless field', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		cleanup.push(() => host.remove());
		const outer = document.createElement('rui-field') as RuiFieldElement;
		outer.innerHTML = `
			<rui-field>
				<label data-rui-field-label>Inner</label>
				<input data-rui-control type="text" name="inner" />
			</rui-field>
			<div><input data-rui-control type="text" name="outer" /></div>
		`;
		host.append(outer);
		await customElements.whenDefined('rui-field');
		await settle();

		const label = outer.querySelector('label') as HTMLLabelElement;
		const [inner] = Array.from(outer.querySelectorAll('input'));
		expect(inner?.id).toBeTruthy();
		expect(label.htmlFor).toBe(inner?.id);
	});
});
