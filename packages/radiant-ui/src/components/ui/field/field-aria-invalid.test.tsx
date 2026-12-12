import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiField } from './field';
import { RuiField as RuiFieldElement } from './field.script';
import { fieldAria, fieldAriaBindings } from './field-aria';
import type { FieldContextValue } from './field-context';
import { RuiLabel } from '../label';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiRadioGroup, RuiRadioGroupElement } from '../radio-group';
import { RuiTagGroup } from '../tag-group';
import { RuiTagGroup as RuiTagGroupElement } from '../tag-group/tag-group.script';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiSelect } from '../select';
import { RuiSelect as RuiSelectElement } from '../select/select.script';
import { RuiFieldError } from './field-error';

void RuiFieldElement;
void RuiCheckboxGroupElement;
void RuiRadioGroupElement;
void RuiTagGroupElement;
void RuiCheckboxElement;
void RuiSelectElement;

const OPTIONS = [
	{ value: 'cat', label: 'Cat' },
	{ value: 'dog', label: 'Dog' },
];

const cleanups: Array<() => void> = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) {
		cleanup();
	}
	document.body.replaceChildren();
});

async function settled(): Promise<void> {
	await Promise.all(
		['rui-field', 'rui-checkbox', 'rui-checkbox-group', 'rui-radio-group', 'rui-tag-group', 'rui-select'].map(
			(tag) => customElements.whenDefined(tag),
		),
	);
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

async function mount(view: JsxRenderable) {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(view);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await settled();
	return {
		host,
		field: host.querySelector('rui-field') as RuiFieldElement,
		async rerender(next: JsxRenderable) {
			root.render(next);
			await settled();
		},
	};
}

function checkboxGroupView(options: typeof OPTIONS, invalid: boolean) {
	return (
		<RuiField error={invalid ? 'Pick one' : undefined}>
			<RuiLabel>Pets</RuiLabel>
			<RuiCheckboxGroup name="pets" options={options} />
			<RuiFieldError />
		</RuiField>
	);
}

function inputs(host: HTMLElement): HTMLInputElement[] {
	return Array.from(host.querySelectorAll<HTMLInputElement>('rui-checkbox input[type="checkbox"]'));
}

describe('an invalid checkbox group in a field', () => {
	it('marks each checkbox invalid and not the group root', async () => {
		const { host } = await mount(checkboxGroupView(OPTIONS, true));

		const root = host.querySelector<HTMLElement>('[data-checkbox-group-root]')!;
		expect(inputs(host)).toHaveLength(2);
		for (const input of inputs(host)) {
			expect(input.getAttribute('aria-invalid')).toBe('true');
		}
		expect(root.hasAttribute('aria-invalid')).toBe(false);
	});

	it('keeps the name and description on the group root', async () => {
		const { host } = await mount(checkboxGroupView(OPTIONS, true));

		const root = host.querySelector<HTMLElement>('[data-checkbox-group-root]')!;
		const label = host.querySelector('[data-rui-field-label]')!;
		const error = host.querySelector('[data-rui-field-error]')!;
		expect(root.getAttribute('aria-labelledby')).toBe(label.id);
		expect(root.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
	});

	it('removes aria-invalid from every checkbox when the error clears', async () => {
		const { host, field } = await mount(checkboxGroupView(OPTIONS, true));

		field.error = '';
		await settled();

		for (const input of inputs(host)) {
			expect(input.hasAttribute('aria-invalid')).toBe(false);
		}
		expect(host.querySelector('[data-checkbox-group-root]')!.hasAttribute('aria-invalid')).toBe(false);
	});

	it('marks a checkbox added while the group is invalid, and clears it with the rest', async () => {
		const { host, field, rerender } = await mount(checkboxGroupView(OPTIONS, true));

		await rerender(checkboxGroupView([...OPTIONS, { value: 'owl', label: 'Owl' }], true));

		expect(inputs(host)).toHaveLength(3);
		for (const input of inputs(host)) {
			expect(input.getAttribute('aria-invalid')).toBe('true');
		}

		field.error = '';
		await settled();
		for (const input of inputs(host)) {
			expect(input.hasAttribute('aria-invalid')).toBe(false);
		}
	});

	it('leaves the checkboxes without aria-invalid while the group is valid', async () => {
		const { host } = await mount(checkboxGroupView(OPTIONS, false));

		for (const input of inputs(host)) {
			expect(input.hasAttribute('aria-invalid')).toBe(false);
		}
	});
});

describe('a target whose role supports aria-invalid', () => {
	it('keeps aria-invalid on the radio group root', async () => {
		const { host } = await mount(
			<RuiField invalid>
				<RuiLabel>Pet</RuiLabel>
				<RuiRadioGroup name="pet" options={OPTIONS} />
			</RuiField>,
		);

		const root = host.querySelector<HTMLElement>('[data-radio-group-root]')!;
		expect(root.getAttribute('role')).toBe('radiogroup');
		expect(root.getAttribute('aria-invalid')).toBe('true');
		for (const input of host.querySelectorAll('input[type="radio"]')) {
			expect(input.hasAttribute('aria-invalid')).toBe(false);
		}
	});

	it('keeps aria-invalid on the select trigger', async () => {
		const { host } = await mount(
			<RuiField invalid>
				<RuiLabel>Pet</RuiLabel>
				<RuiSelect name="pet" options={OPTIONS} />
			</RuiField>,
		);

		expect(host.querySelector('[data-select-trigger]')!.getAttribute('aria-invalid')).toBe('true');
	});
});

describe('a tag group in a field', () => {
	it('keeps aria-invalid on its list, which holds no native control to hand it to', async () => {
		const { host } = await mount(
			<RuiField invalid>
				<RuiLabel>Pets</RuiLabel>
				<RuiTagGroup name="pets" tags={OPTIONS} />
			</RuiField>,
		);

		const list = host.querySelector<HTMLElement>('[data-tag-list]')!;
		expect(list.getAttribute('role')).toBe('list');
		expect(list.getAttribute('aria-invalid')).toBe('true');
		for (const tag of host.querySelectorAll('[data-tag]')) {
			expect(tag.hasAttribute('aria-invalid')).toBe(false);
		}
	});
});

describe('the attributes a host paints from the field', () => {
	const invalidField: FieldContextValue = {
		controlId: 'c',
		descriptionId: 'd',
		errorId: 'e',
		labelId: 'l',
		describedBy: 'e',
		error: 'Bad',
		invalid: true,
		required: false,
	};

	it('carries aria-invalid for a target role that supports it', () => {
		expect(fieldAria(invalidField)['aria-invalid']).toBe('true');
		expect(fieldAria(invalidField, 'radiogroup')['aria-invalid']).toBe('true');
	});

	it('omits aria-invalid for a group or list target but keeps its name and description', () => {
		for (const role of ['group', 'list']) {
			const aria = fieldAria(invalidField, role);
			expect('aria-invalid' in aria).toBe(false);
			expect(aria['aria-labelledby']).toBe('l');
			expect(aria['aria-describedby']).toBe('e');
		}
	});

	it('binds no aria-invalid for a group or list target', () => {
		const painted = (role?: string) =>
			fieldAriaBindings('[role]', role).map((binding) => {
				const attr = 'attr' in binding ? binding.attr : undefined;
				return [attr, binding.map?.(invalidField)] as const;
			});
		expect(painted('group').find(([attr]) => attr === 'aria-invalid')?.[1]).toBeUndefined();
		expect(painted().find(([attr]) => attr === 'aria-invalid')?.[1]).toBe('true');
	});
});
