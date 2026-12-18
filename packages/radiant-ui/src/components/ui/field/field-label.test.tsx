import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiField } from './field';
import { RuiLabel } from '../label';
import { RuiListbox } from '../listbox';
import { RuiCheckbox } from '../checkbox';
import { RuiSwitch } from '../switch';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiRadioGroup } from '../radio-group';
import { RuiSelect } from '../select';
import { RuiTagGroup } from '../tag-group';
import { RuiDateInput } from '../date-input';
import { RuiNumberField } from '../number-field';
import { RuiField as RuiFieldScript } from './field.script';
import { RuiListbox as RuiListboxScript } from '../listbox/listbox.script';
void RuiFieldScript;
void RuiListboxScript;
import '../checkbox/checkbox.script';
import '../switch/switch.script';
import '../checkbox-group/checkbox-group.script';
import '../radio-group/radio-group.script';
import '../select/select.script';
import '../tag-group/tag-group.script';
import '../date-input/date-input.script';
import '../number-field/number-field.script';

function mount(element: JsxRenderable): { host: HTMLElement; cleanup: () => void } {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root = createRoot(host);
	root.render(element);
	return {
		host,
		cleanup: () => {
			root.unmount();
			host.remove();
		},
	};
}

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-field');
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

describe('RuiField labeling', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('associates a native input with htmlFor only', async () => {
		const { host, cleanup } = mount(
			<RuiField>
				<RuiLabel>Email</RuiLabel>
				<input name="email" data-rui-control type="email" />
			</RuiField>,
		);
		await settled();

		const input = host.querySelector('input') as HTMLInputElement;
		const label = host.querySelector('label') as HTMLLabelElement;
		expect(input.id).toBeTruthy();
		expect(label.htmlFor).toBe(input.id);
		expect(input.hasAttribute('aria-labelledby')).toBe(false);
		cleanup();
	});

	it('associates a listbox with aria-labelledby', async () => {
		const { host, cleanup } = mount(
			<RuiField>
				<RuiLabel>Framework</RuiLabel>
				<RuiListbox
					name="framework"
					label="Framework"
					options={[
						{ value: 'radiant', label: 'Radiant' },
						{ value: 'react', label: 'React' },
					]}
				/>
			</RuiField>,
		);
		await settled();
		await customElements.whenDefined('rui-listbox');

		const list = host.querySelector('[role="listbox"]') as HTMLElement;
		const label = host.querySelector('label') as HTMLLabelElement;
		expect(label.hasAttribute('for')).toBe(false);
		expect(label.control).toBeNull();
		expect(list.getAttribute('aria-labelledby')).toBe(label.id);
		expect(list.hasAttribute('aria-label')).toBe(false);
		cleanup();
	});
	it('falls back to the control label when the visible label is removed', async () => {
		const { host, cleanup } = mount(
			<RuiField>
				<RuiLabel>Framework</RuiLabel>
				<RuiListbox
					name="framework"
					label="Pick a framework"
					options={[{ value: 'radiant', label: 'Radiant' }]}
				/>
			</RuiField>,
		);
		await settled();
		await customElements.whenDefined('rui-listbox');
		const list = host.querySelector('[role="listbox"]') as HTMLElement;
		expect(list.hasAttribute('aria-labelledby')).toBe(true);

		host.querySelector('label')!.remove();
		(host.querySelector('rui-field') as RuiFieldScript).invalid = true;
		await settled();

		expect(list.hasAttribute('aria-labelledby')).toBe(false);
		expect(list.getAttribute('aria-label')).toBe('Pick a framework');
		cleanup();
	});

	const OPTIONS = [
		{ value: 'cat', label: 'Cat' },
		{ value: 'dog', label: 'Dog' },
	];

	const NON_LABELABLE: Array<{ name: string; view: JsxRenderable; target: string }> = [
		{
			name: 'checkbox group',
			view: (
				<RuiField>
					<RuiLabel>Pets</RuiLabel>
					<RuiCheckboxGroup name="pets" options={OPTIONS} />
				</RuiField>
			),
			target: '[data-checkbox-group-root]',
		},
		{
			name: 'radio group',
			view: (
				<RuiField>
					<RuiLabel>Pets</RuiLabel>
					<RuiRadioGroup name="pets" options={OPTIONS} />
				</RuiField>
			),
			target: '[data-radio-group-root]',
		},
		{
			name: 'tag group',
			view: (
				<RuiField>
					<RuiLabel>Pets</RuiLabel>
					<RuiTagGroup name="pets" tags={OPTIONS} />
				</RuiField>
			),
			target: '[data-tag-list]',
		},
		{
			name: 'date input',
			view: (
				<RuiField>
					<RuiLabel>Pets</RuiLabel>
					<RuiDateInput name="pets" value="2026-08-01" locale="en-US" />
				</RuiField>
			),
			target: '[data-ref="root"]',
		},
		{
			name: 'select',
			view: (
				<RuiField>
					<RuiLabel>Pets</RuiLabel>
					<RuiSelect name="pets" options={OPTIONS} />
				</RuiField>
			),
			target: '[data-select-trigger]',
		},
	];

	it.each(NON_LABELABLE)(
		'gives the label no for on a $name and names it with aria-labelledby',
		async ({ view, target }) => {
			const { host, cleanup } = mount(view);
			await settled();
			await customElements.whenDefined('rui-select');
			await settled();

			const label = host.querySelector('label') as HTMLLabelElement;
			const element = host.querySelector<HTMLElement>(target) as HTMLElement;
			expect(label.hasAttribute('for')).toBe(false);
			expect(label.control).toBeNull();
			expect(label.id).toBeTruthy();
			expect(element.getAttribute('aria-labelledby')).toBe(label.id);
			cleanup();
		},
	);

	it('keeps a for the author set on the label of a non-labelable target', async () => {
		const { host, cleanup } = mount(
			<RuiField>
				<RuiLabel htmlFor="elsewhere">Pets</RuiLabel>
				<RuiCheckboxGroup name="pets" options={OPTIONS} />
			</RuiField>,
		);
		await settled();

		expect(host.querySelector('label')!.getAttribute('for')).toBe('elsewhere');
		cleanup();
	});

	it('points the label at a native checkbox, a switch and a number input', async () => {
		const { host, cleanup } = mount(
			<div>
				<RuiField>
					<RuiLabel>Agree</RuiLabel>
					<RuiCheckbox name="agree" />
				</RuiField>
				<RuiField>
					<RuiLabel>Notify</RuiLabel>
					<RuiSwitch name="notify" />
				</RuiField>
				<RuiField>
					<RuiLabel>Count</RuiLabel>
					<RuiNumberField name="count" value={3} />
				</RuiField>
			</div>,
		);
		await settled();

		for (const label of host.querySelectorAll('label')) {
			expect(label.control?.localName).toBe('input');
			expect(label.closest('rui-field')?.contains(label.control)).toBe(true);
		}
		cleanup();
	});

	it('takes back the for it wrote when the control becomes a non-labelable target', async () => {
		const { host, cleanup } = mount(
			<RuiField>
				<RuiLabel>Pets</RuiLabel>
				<input name="pets" data-rui-control type="text" />
			</RuiField>,
		);
		await settled();
		const label = host.querySelector('label') as HTMLLabelElement;
		const input = host.querySelector('input') as HTMLInputElement;
		expect(label.control).toBe(input);

		const group = document.createElement('div');
		group.setAttribute('role', 'group');
		group.setAttribute('data-rui-control', '');
		input.replaceWith(group);
		(host.querySelector('rui-field') as RuiFieldScript).invalid = true;
		await settled();

		expect(label.hasAttribute('for')).toBe(false);
		expect(group.getAttribute('aria-labelledby')).toBe(label.id);
		cleanup();
	});
});
