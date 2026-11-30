import { describe, expect, it, vi } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { RuiButton } from '../button/button';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiInput } from '../input';
import { RuiTextarea } from '../textarea';
import { RuiLabel } from '../label';
import { RuiSwitch } from '../switch';
import { RuiDateField } from '../date-field';
import { RuiDateInput } from '../date-input';
import { RuiNumberField } from '../number-field';
import { RuiSlider } from '../slider';
import { RuiKnob } from '../knob';
import {
	RuiCombobox,
	RuiComboboxClear,
	RuiComboboxControl,
	RuiComboboxInput,
	RuiComboboxListbox,
	RuiComboboxTrigger,
} from '../combobox';
import { RuiListbox, RuiListboxOption } from '../listbox';
import {
	RuiSelect,
	RuiSelectClear,
	RuiSelectControl,
	RuiSelectListbox,
	RuiSelectToggle,
	RuiSelectTrigger,
	RuiSelectValue,
} from '../select';
import { RuiForm } from './form';
import { RuiSwitch as RuiSwitchScript } from '../switch/switch.script';
import { RuiDateField as RuiDateFieldScript } from '../date-field/date-field.script';
import { RuiDateInput as RuiDateInputScript } from '../date-input/date-input.script';
import { RuiNumberField as RuiNumberFieldScript } from '../number-field/number-field.script';
import { RuiSlider as RuiSliderScript } from '../slider/slider.script';
import { RuiKnob as RuiKnobScript } from '../knob/knob.script';
import { findFieldControl, findFieldError, registerFieldControl } from '@/lib/form/control-protocol';
import { RuiField as RuiFieldElement } from '../field/field.script';
import { RuiForm as RuiFormElement } from './form.script';
import type { FormContextValue } from '@/lib/form/form-context';
import type { FieldRules } from '@/lib/form/types';
void RuiFieldElement;
void RuiFormElement;
void RuiSwitchScript;
void RuiDateFieldScript;
void RuiDateInputScript;
void RuiNumberFieldScript;
void RuiSliderScript;
void RuiKnobScript;

const LANGUAGE_OPTIONS = [
	{ value: 'js', label: 'JavaScript' },
	{ value: 'ts', label: 'TypeScript' },
];

function LanguageSelect({ value }: { value?: string }) {
	return (
		<RuiSelect name="language" placeholder="Select a language" value={value}>
			<RuiSelectControl>
				<RuiSelectTrigger>
					<RuiSelectValue />
				</RuiSelectTrigger>
				<RuiSelectClear />
				<RuiSelectToggle />
			</RuiSelectControl>
			<RuiSelectListbox>
				<RuiListbox embedded>
					{LANGUAGE_OPTIONS.map((option) => (
						<RuiListboxOption value={option.value}>{option.label}</RuiListboxOption>
					))}
				</RuiListbox>
			</RuiSelectListbox>
		</RuiSelect>
	);
}

function LanguageCombobox({ value }: { value?: string }) {
	return (
		<RuiCombobox name="language" placeholder="Select a language" value={value}>
			<RuiComboboxControl>
				<RuiComboboxInput />
				<RuiComboboxClear />
				<RuiComboboxTrigger />
			</RuiComboboxControl>
			<RuiComboboxListbox>
				<RuiListbox embedded>
					{LANGUAGE_OPTIONS.map((option) => (
						<RuiListboxOption value={option.value}>{option.label}</RuiListboxOption>
					))}
				</RuiListbox>
			</RuiComboboxListbox>
		</RuiCombobox>
	);
}

async function flushRender(): Promise<void> {
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			requestAnimationFrame(() => resolve());
		});
	});
}

async function flushFirstConnect(): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
}

describe('RuiField view', () => {
	it('serializes rules into the rui-field template', () => {
		const view = RuiField({
			rules: { required: 'Email is required' },
			children: null,
		});
		expect(JSON.stringify(view)).toContain('Email is required');
	});
});

describe('rui-field composed content discovery', () => {
	it('calls RuiForm onSubmit with validated values', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		const submitted: Array<Record<string, unknown>> = [];
		root.render(
			<RuiForm
				defaultValues={{ email: 'hello@example.com' }}
				onSubmit={(values) => {
					submitted.push(values);
				}}
			>
				<RuiField>
					<RuiLabel>Email</RuiLabel>
					<RuiInput name="email" type="email" />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		const save = host.querySelector('button') as HTMLButtonElement;
		save.click();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(submitted).toEqual([{ email: 'hello@example.com' }]);
		host.remove();
	});

	it('submits the native form after validation when action or method is provided', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ email: 'hello@example.com' }} action="/accounts" method="post">
				<RuiField>
					<RuiLabel>Email</RuiLabel>
					<RuiInput name="email" type="email" />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		const form = host.querySelector('rui-form') as RuiFormElement;
		const nativeForm = form.getRef<HTMLFormElement>('form')!;
		const submit = vi.fn();
		nativeForm.submit = submit;

		const save = host.querySelector('button') as HTMLButtonElement;
		save.click();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(nativeForm.action).toContain('/accounts');
		expect(nativeForm.method).toBe('post');
		expect(submit).toHaveBeenCalledOnce();
		host.remove();
	});

	it('copies an action and method set after render onto the native form it submits', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ email: 'hello@example.com' }}>
				<RuiField>
					<RuiInput name="email" type="email" />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);
		await customElements.whenDefined('rui-form');
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));
		const form = host.querySelector('rui-form') as RuiFormElement;
		const nativeForm = form.getRef<HTMLFormElement>('form')!;
		const submit = vi.fn();
		nativeForm.submit = submit;

		form.action = '/later';
		form.method = 'post';
		await new Promise((resolve) => setTimeout(resolve, 0));
		(host.querySelector('button') as HTMLButtonElement).click();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(nativeForm.getAttribute('action')).toBe('/later');
		expect(nativeForm.method).toBe('post');
		expect(submit).toHaveBeenCalledOnce();
		host.remove();
	});

	it('publishes a custom host onto native FormData', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiField>
					<RuiDateInput name="when" value="2026-08-20" />
				</RuiField>
			</form>,
		);

		await customElements.whenDefined('rui-field');
		await customElements.whenDefined('rui-date-input');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		expect(new FormData(nativeForm).get('when')).toBe('2026-08-20');
		host.remove();
	});

	it('submits a named date-input without RuiField', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiDateInput name="when" value="2026-08-20" />
			</form>,
		);

		await customElements.whenDefined('rui-date-input');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		expect(new FormData(nativeForm).get('when')).toBe('2026-08-20');
		host.remove();
	});

	it('submits an empty named date as an empty value', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<form>
				<RuiDateInput name="when" value="" />
			</form>,
		);
		await customElements.whenDefined('rui-date-input');
		await flushRender();
		await flushFirstConnect();

		expect(new FormData(host.querySelector('form')!).getAll('when')).toEqual(['']);
		host.remove();
	});

	it('keeps fieldset disability separate from the authored disabled attribute', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<form>
				<fieldset>
					<RuiDateInput name="when" value="2026-08-20" />
					<RuiNumberField name="quantity" value={3} />
					<RuiSlider name="level" value={25} />
					<RuiKnob name="gain" value={25} />
				</fieldset>
			</form>,
		);
		await customElements.whenDefined('rui-date-input');
		await customElements.whenDefined('rui-number-field');
		await customElements.whenDefined('rui-slider');
		await customElements.whenDefined('rui-knob');
		await flushRender();
		await flushFirstConnect();

		const fieldset = host.querySelector('fieldset')!;
		const date = host.querySelector('rui-date-input')!;
		const quantity = host.querySelector('rui-number-field')!;
		const slider = host.querySelector('rui-slider')!;
		const knob = host.querySelector('rui-knob')!;
		fieldset.disabled = true;
		await flushRender();
		expect(date.hasAttribute('disabled')).toBe(false);
		expect(quantity.hasAttribute('disabled')).toBe(false);
		expect(slider.hasAttribute('disabled')).toBe(false);
		expect(knob.hasAttribute('disabled')).toBe(false);
		expect((slider.querySelector('[data-thumb="value"]') as HTMLButtonElement).disabled).toBe(true);
		expect((knob.querySelector('[data-ref="control"]') as HTMLButtonElement).disabled).toBe(true);
		expect(quantity.querySelector('[data-number-field-input]')!.matches(':disabled')).toBe(true);
		fieldset.disabled = false;
		await flushRender();
		expect((slider.querySelector('[data-thumb="value"]') as HTMLButtonElement).disabled).toBe(false);
		expect((knob.querySelector('[data-ref="control"]') as HTMLButtonElement).disabled).toBe(false);
		expect(new FormData(host.querySelector('form')!).get('when')).toBe('2026-08-20');
		expect(new FormData(host.querySelector('form')!).get('level')).toBe('25');
		expect(new FormData(host.querySelector('form')!).get('gain')).toBe('25');
		expect(quantity.querySelector('[data-number-field-input]')!.matches(':disabled')).toBe(false);
		expect(new FormData(host.querySelector('form')!).get('quantity')).toBe('3');
		host.remove();
	});

	it('submits a registered third-party FACE once through its host', async () => {
		class ReviewFace extends HTMLElement {
			static get formAssociated(): boolean {
				return true;
			}
			private readonly internals = this.attachInternals();
			connectedCallback(): void {
				this.internals.setFormValue(this.getAttribute('value') ?? '');
			}
		}
		if (!customElements.get('x-review-face')) customElements.define('x-review-face', ReviewFace);
		registerFieldControl('x-review-face', {
			read: (host) => host.getAttribute('value') ?? '',
			write: (host, value) => host.setAttribute('value', String(value)),
		});

		const form = document.createElement('form');
		const field = document.createElement('rui-field');
		const control = document.createElement('x-review-face');
		control.setAttribute('name', 'tone');
		control.setAttribute('value', 'blue');
		control.setAttribute('data-rui-aria-target', 'input');
		const input = document.createElement('input');
		control.append(input);
		field.append(control);
		form.append(field);
		document.body.append(form);
		await flushFirstConnect();

		expect(new FormData(form).getAll('tone')).toEqual(['blue']);
		form.remove();
	});

	it('resets a date field parent with its form-associated child', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<form>
				<RuiDateField name="when" value="2026-08-20" />
			</form>,
		);
		await customElements.whenDefined('rui-date-field');
		await customElements.whenDefined('rui-date-input');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form')!;
		const date = host.querySelector('rui-date-field') as HTMLElement & { value: string };
		date.value = '2026-09-01';
		await flushRender();
		nativeForm.reset();
		await flushRender();
		expect(date.value).toBe('2026-08-20');
		expect(new FormData(nativeForm).get('when')).toBe('2026-08-20');
		host.remove();
	});

	it('writes a field default into the number input, keeps no copy on the host and reads a cleared input as empty', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<RuiForm defaultValues={{ qty: 5 }}>
				<RuiField>
					<RuiNumberField name="qty" />
				</RuiField>
			</RuiForm>,
		);
		await customElements.whenDefined('rui-number-field');
		await flushRender();
		await flushFirstConnect();
		const form = host.querySelector('rui-form') as RuiFormElement;
		const number = host.querySelector('rui-number-field') as RuiNumberFieldScript;
		const input = host.querySelector('[data-number-field-input]') as HTMLInputElement;
		expect([input.value, number.hasAttribute('value')]).toEqual(['5', false]);

		input.value = '';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await flushRender();

		expect(form.formProvider.getContext().store?.getValue('qty')).toBe('');
		host.remove();
	});

	it('restores the authored number on form reset after the visitor typed another', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<form>
				<RuiNumberField name="qty" value={3} />
			</form>,
		);
		await customElements.whenDefined('rui-number-field');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		const number = host.querySelector('rui-number-field') as RuiNumberFieldScript;
		const input = host.querySelector('[data-number-field-input]') as HTMLInputElement;
		input.value = '9';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await flushRender();
		const attr = input.getAttribute('value');
		nativeForm.reset();

		expect([attr, input.getAttribute('value'), input.value, number.value]).toEqual(['3', '3', '3', 3]);
		host.remove();
	});

	it('restores the authored value on form reset', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiDateInput name="when" value="2026-08-20" />
			</form>,
		);

		await customElements.whenDefined('rui-date-input');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		const date = host.querySelector('rui-date-input') as HTMLElement & { value: string };
		date.value = '1999-01-01';
		nativeForm.reset();

		expect(date.value).toBe('2026-08-20');
		host.remove();
	});

	it('resets a FACE host after it receives its name later', async () => {
		const form = document.createElement('form');
		const date = document.createElement('rui-date-input') as HTMLElement & {
			value: string;
			name: string;
			updateComplete: Promise<void>;
		};
		const knob = document.createElement('rui-knob') as HTMLElement & {
			value: number;
			name: string;
			updateComplete: Promise<void>;
		};
		date.setAttribute('value', '2026-08-20');
		knob.setAttribute('value', '25');
		form.append(date, knob);
		document.body.append(form);
		await Promise.all([date.updateComplete, knob.updateComplete]);

		date.name = 'when';
		knob.name = 'gain';
		date.value = '2026-09-01';
		knob.value = 75;
		await Promise.all([date.updateComplete, knob.updateComplete]);
		form.reset();

		expect(date.value).toBe('2026-08-20');
		expect(knob.value).toBe(25);
		form.remove();
	});

	it('submits a number-field once, through its native input', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiField>
					<RuiNumberField name="quantity" value={3} />
				</RuiField>
			</form>,
		);

		await customElements.whenDefined('rui-field');
		await customElements.whenDefined('rui-number-field');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		expect(new FormData(nativeForm).getAll('quantity')).toEqual(['3']);
		host.remove();
	});

	it('does not double-submit a native text control', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiField>
					<RuiInput name="email" type="email" value="hello@example.com" />
				</RuiField>
			</form>,
		);

		await customElements.whenDefined('rui-field');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		expect(new FormData(nativeForm).getAll('email')).toEqual(['hello@example.com']);
		host.remove();
	});

	it('lists a switch through the host name', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiField>
					<RuiSwitch name="notifications" />
				</RuiField>
			</form>,
		);

		await customElements.whenDefined('rui-field');
		await customElements.whenDefined('rui-switch');
		await flushRender();
		await flushFirstConnect();

		expect(host.querySelector('input')?.getAttribute('name')).toBe('notifications');
		host.remove();
	});

	it('lists the combobox selection without including its filter text', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<form>
				<RuiField>
					<LanguageCombobox value="js" />
				</RuiField>
			</form>,
		);

		await customElements.whenDefined('rui-field');
		await customElements.whenDefined('rui-combobox');
		await flushRender();
		await flushFirstConnect();

		const nativeForm = host.querySelector('form') as HTMLFormElement;
		const filter = nativeForm.querySelector<HTMLInputElement>('[data-combobox-input]')!;
		filter.value = 'TypeScript';
		expect(new FormData(nativeForm).getAll('language')).toEqual(['js']);
		host.remove();
	});

	it('finds control and error nodes among Radiant slotted content', async () => {
		const form = document.createElement('rui-form') as RuiFormElement;
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.rules = { required: 'Email is required' };
		field.innerHTML = `
			<label class="rui-label" data-rui-field-label>Email</label>
			<input data-rui-control type="email" name="email" />
			<p class="rui-field__error" data-rui-field-error role="alert" hidden></p>
		`;

		form.appendChild(field);
		document.body.append(form);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await flushRender();

		expect(findFieldControl(field)).not.toBeNull();
		expect(findFieldError(field)).not.toBeNull();

		form.remove();
	});

	it('ignores unmarked native inputs and discovers library hosts', async () => {
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.innerHTML = `
			<label class="rui-label" data-rui-field-label>Plan</label>
			<input type="text" value="ignored" />
			<rui-select name="plan" value="pro"></rui-select>
		`;
		document.body.append(field);

		await customElements.whenDefined('rui-field');
		await flushRender();

		expect(findFieldControl(field)?.localName).toBe('rui-select');

		field.remove();
	});

	it('prefers a composed select host over its embedded listbox', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiField>
				<LanguageSelect />
			</RuiField>,
		);

		await flushRender();

		const field = host.querySelector('rui-field') as RuiFieldElement;
		expect(findFieldControl(field)?.localName).toBe('rui-select');
		root.unmount();
		host.remove();
	});

	it.each([
		['select', LanguageSelect, 'rui-select', '[data-select-clear]', '[data-select-value]'],
		['combobox', LanguageCombobox, 'rui-combobox', '[data-combobox-clear]', '[data-combobox-input]'],
	] as const)(
		'applies a form default to a composed %s',
		async (_name, Control, hostTag, clearSelector, valueSelector) => {
			const host = document.createElement('div');
			document.body.append(host);
			const root = createRoot(host);
			root.render(
				<RuiForm defaultValues={{ language: ['ts'] }}>
					<RuiField defaultValue={['ts']}>
						<Control />
					</RuiField>
				</RuiForm>,
			);

			await flushRender();
			await flushFirstConnect();

			const control = host.querySelector(hostTag) as HTMLElement & { value: string[] };
			const clear = host.querySelector(clearSelector) as HTMLButtonElement;
			expect(control.value).toEqual(['ts']);
			expect(clear.hidden).toBe(false);
			const valueTarget = host.querySelector(valueSelector);
			if (valueTarget instanceof HTMLInputElement) {
				expect(valueTarget.value).toBe('TypeScript');
			} else {
				expect(valueTarget?.textContent).toContain('TypeScript');
			}
			root.unmount();
			host.remove();
		},
	);

	it('retries a field default when its composed select appears after registration', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ language: ['ts'] }}>
				<RuiField />
			</RuiForm>,
		);

		await flushRender();

		root.render(
			<RuiForm defaultValues={{ language: ['ts'] }}>
				<RuiField>
					<LanguageSelect />
				</RuiField>
			</RuiForm>,
		);

		await flushRender();
		await flushFirstConnect();

		const select = host.querySelector('rui-select') as HTMLElement & { value: string[] };
		expect(select.value).toEqual(['ts']);
		expect((host.querySelector('[data-select-clear]') as HTMLButtonElement).hidden).toBe(false);
		root.unmount();
		host.remove();
	});

	it.each([
		['select', LanguageSelect, 'rui-select', '[data-select-clear]', '[data-select-value]'],
		['combobox', LanguageCombobox, 'rui-combobox', '[data-combobox-clear]', '[data-combobox-input]'],
	] as const)(
		'keeps a composed %s empty without a field default',
		async (_name, Control, hostTag, clearSelector, valueSelector) => {
			const host = document.createElement('div');
			document.body.append(host);
			const root = createRoot(host);
			root.render(
				<RuiField>
					<Control />
				</RuiField>,
			);

			await flushRender();
			await flushFirstConnect();

			const control = host.querySelector(hostTag) as HTMLElement & { value: string[] };
			const clear = host.querySelector(clearSelector) as HTMLButtonElement;
			expect(control.value).toEqual([]);
			expect(clear.hidden).toBe(true);
			const valueTarget = host.querySelector(valueSelector);
			if (valueTarget instanceof HTMLInputElement) {
				expect(valueTarget.value).toBe('');
			} else {
				expect(valueTarget?.textContent).toContain('Select a language');
			}
			root.unmount();
			host.remove();
		},
	);

	it('shows validation message after invalid submit', async () => {
		const form = document.createElement('rui-form') as RuiFormElement;
		const nativeForm = document.createElement('form');
		nativeForm.className = 'rui-form';
		nativeForm.setAttribute('data-ref', 'form');
		nativeForm.noValidate = true;
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.rules = { required: 'Email is required' };
		field.innerHTML = `
			<label class="rui-label" data-rui-field-label>Email</label>
			<input data-rui-control type="email" name="email" />
			<p class="rui-field__error" data-rui-field-error role="alert" hidden></p>
		`;

		nativeForm.append(field);
		form.append(nativeForm);
		document.body.append(form);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await flushRender();
		await flushFirstConnect();

		expect(form.getRef<HTMLFormElement>('form')).toBe(nativeForm);

		let invalid = false;
		form.addEventListener('rui-invalid', () => {
			invalid = true;
		});

		nativeForm.requestSubmit();
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(invalid).toBe(true);

		const ctx = (form as unknown as { formProvider: { getContext(): FormContextValue } }).formProvider.getContext();
		expect(ctx.fields.email?.error).toBe('Email is required');
		expect(ctx.fields.email?.invalid).toBe(true);
		expect(ctx.errors.email?.message).toBe('Email is required');

		const control = findFieldControl(field);
		expect(control?.getAttribute('aria-invalid')).toBe('true');

		const errorEl = findFieldError(field);
		expect(errorEl?.textContent).toBe('Email is required');
		expect(errorEl?.hidden).toBe(false);

		form.remove();
	});

	describe('form-associated control validity', () => {
		class CodeFace extends HTMLElement {
			static get formAssociated(): boolean {
				return true;
			}
			readonly internals = this.attachInternals();
			get validity(): ValidityState {
				return this.internals.validity;
			}
			get validationMessage(): string {
				return this.internals.validationMessage;
			}
		}

		async function mountCodeField(rules?: FieldRules) {
			if (!customElements.get('x-code-face')) customElements.define('x-code-face', CodeFace);
			registerFieldControl('x-code-face', {
				read: (host) => host.getAttribute('value') ?? '',
				write: (host, value) => host.setAttribute('value', value == null ? '' : String(value)),
			});
			const form = document.createElement('rui-form') as RuiFormElement;
			const nativeForm = document.createElement('form');
			nativeForm.className = 'rui-form';
			nativeForm.setAttribute('data-ref', 'form');
			nativeForm.noValidate = true;
			const field = document.createElement('rui-field') as RuiFieldElement;
			if (rules) field.rules = rules;
			field.innerHTML = `
				<x-code-face name="code"></x-code-face>
				<p class="rui-field__error" data-rui-field-error role="alert" hidden></p>
			`;
			nativeForm.append(field);
			form.append(nativeForm);
			document.body.append(form);
			await customElements.whenDefined('rui-form');
			await customElements.whenDefined('rui-field');
			await flushRender();
			await flushFirstConnect();
			return { form, nativeForm, field, face: field.querySelector('x-code-face') as CodeFace };
		}

		async function submit(nativeForm: HTMLFormElement): Promise<void> {
			nativeForm.requestSubmit();
			await flushRender();
			await new Promise((resolve) => setTimeout(resolve, 0));
		}

		it('blocks submission and shows the control message', async () => {
			const { form, nativeForm, field, face } = await mountCodeField();
			face.internals.setValidity({ customError: true }, 'Enter all 6 characters');
			const onSubmit = vi.fn();
			form.addEventListener('rui-submit', onSubmit);

			await submit(nativeForm);

			expect(onSubmit).not.toHaveBeenCalled();
			expect(findFieldError(field)?.textContent).toBe('Enter all 6 characters');
			expect(face.getAttribute('aria-invalid')).toBe('true');
			form.remove();
		});

		it('clears the error when the control becomes valid and dispatches input', async () => {
			const { form, nativeForm, field, face } = await mountCodeField();
			face.internals.setValidity({ customError: true }, 'Enter all 6 characters');
			await submit(nativeForm);
			expect(findFieldError(field)?.textContent).toBe('Enter all 6 characters');

			face.setAttribute('value', '123456');
			face.internals.setValidity({});
			face.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
			await flushRender();
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(findFieldError(field)?.hidden).toBe(true);
			expect(face.getAttribute('aria-invalid')).not.toBe('true');
			form.remove();
		});

		it('lets a rule message win over the control message', async () => {
			const { form, nativeForm, field, face } = await mountCodeField({ required: 'Code is required' });
			face.internals.setValidity({ customError: true }, 'Native message');

			await submit(nativeForm);

			expect(findFieldError(field)?.textContent).toBe('Code is required');
			form.remove();
		});
	});

	it('validates email and bio like the Validation story', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ email: '', bio: '' }} mode="onSubmit" reValidateMode="onChange">
				<RuiField rules={{ required: 'Email is required' }}>
					<RuiLabel>Email</RuiLabel>
					<RuiInput name="email" type="email" />
					<RuiFieldError />
				</RuiField>
				<RuiField rules={{ minLength: { value: 10, message: 'At least 10 characters' } }}>
					<RuiLabel>Bio</RuiLabel>
					<RuiTextarea name="bio" rows={3} />
					<RuiFieldError />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		const save = host.querySelector('button') as HTMLButtonElement;
		await save.click();
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		const [emailField, bioField] = Array.from(host.querySelectorAll<RuiFieldElement>('rui-field'));
		expect(findFieldError(emailField)?.textContent).toBe('Email is required');
		expect(findFieldError(bioField)?.textContent).toBe('At least 10 characters');
		host.remove();
	});

	it('validates through Radiant JSX views (Storybook path)', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ email: '' }} mode="onSubmit" reValidateMode="onChange">
				<RuiField rules={{ required: 'Email is required' }}>
					<RuiLabel>Email</RuiLabel>
					<RuiInput name="email" type="email" placeholder="you@example.com" />
					<RuiFieldError />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await flushRender();
		await flushFirstConnect();

		const form = host.querySelector('rui-form') as RuiFormElement;
		const field = host.querySelector('rui-field') as RuiFieldElement;
		expect(form).not.toBeNull();
		expect(field).not.toBeNull();
		expect(field.rules).toBeTruthy();

		const save = host.querySelector('button') as HTMLButtonElement;
		await save.click();
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(findFieldError(field)?.textContent).toBe('Email is required');

		host.remove();
	});

	/**
	 * Regression guard: `readFieldRules()` must use the live `rules` prop as-is — including
	 * a `validate` function — rather than anything derived from `fieldProvider`'s hydrated
	 * (JSON-safe-only) context, which is only ever populated by a real SSR round-trip.
	 */
	it('runs a custom validate function passed via the rules prop through the RuiField view', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		const validate = (value: unknown) => (value === 'taken@example.com' ? 'Email already in use' : true);
		root.render(
			<RuiForm defaultValues={{ email: '' }} mode="onSubmit">
				<RuiField rules={{ validate }}>
					<RuiLabel>Email</RuiLabel>
					<RuiInput name="email" type="email" />
					<RuiFieldError />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await flushRender();
		await flushFirstConnect();

		const field = host.querySelector('rui-field') as RuiFieldElement;
		const email = findFieldControl(field) as HTMLInputElement;
		email.focus();
		email.value = 'taken@example.com';
		email.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
		await flushRender();

		const save = host.querySelector('button') as HTMLButtonElement;
		await save.click();
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(findFieldError(field)?.textContent).toBe('Email already in use');
		host.remove();
	});

	it('clears email error after valid input when reValidateMode is onChange', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ email: '' }} mode="onSubmit" reValidateMode="onChange">
				<RuiField rules={{ required: 'Email is required' }}>
					<RuiLabel>Email</RuiLabel>
					<RuiInput name="email" type="email" />
					<RuiFieldError />
				</RuiField>
				<RuiButton type="submit">Save</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await flushRender();
		await flushFirstConnect();

		const field = host.querySelector('rui-field') as RuiFieldElement;
		const save = host.querySelector('button') as HTMLButtonElement;
		await save.click();
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(findFieldError(field)?.textContent).toBe('Email is required');

		const email = findFieldControl(field) as HTMLInputElement;
		email.focus();
		email.value = 'hello@example.com';
		email.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(findFieldError(field)?.textContent).toBe('');
		expect(findFieldError(field)?.hidden).toBe(true);

		host.remove();
	});

	it('validates an empty date field inside a form', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ appointment: '' }} mode="onSubmit">
				<RuiField rules={{ required: 'Pick a date' }}>
					<RuiLabel>Appointment</RuiLabel>
					<RuiDateField name="appointment" locale="en-US" />
					<RuiFieldError />
				</RuiField>
				<RuiButton type="submit">Book</RuiButton>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await customElements.whenDefined('rui-date-field');
		await flushRender();
		await flushFirstConnect();

		const field = host.querySelector('rui-field') as RuiFieldElement;
		const save = host.querySelector('button[type="submit"]') as HTMLButtonElement;
		await save.click();
		await flushRender();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(findFieldError(field)?.textContent).toBe('Pick a date');

		host.remove();
	});

	it('renders a single switch inside rui-field (no duplicate slotted copy)', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(
			<RuiForm defaultValues={{ notifications: false }}>
				<RuiField>
					<RuiSwitch name="notifications">Email notifications</RuiSwitch>
					<RuiFieldDescription>Receive product updates by email.</RuiFieldDescription>
				</RuiField>
			</RuiForm>,
		);

		await customElements.whenDefined('rui-form');
		await customElements.whenDefined('rui-field');
		await customElements.whenDefined('rui-switch');
		await flushRender();
		await flushFirstConnect();

		const field = host.querySelector('rui-field') as RuiFieldElement;
		expect(field.querySelectorAll('rui-switch')).toHaveLength(1);
		expect(field.querySelectorAll('.rui-switch__track')).toHaveLength(1);
		expect(field.querySelectorAll('input[role="switch"]')).toHaveLength(1);

		host.remove();
	});
});
