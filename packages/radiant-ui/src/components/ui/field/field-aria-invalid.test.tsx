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
import { RuiDateInput, RuiDateInputElement } from '../date-input';
import { RuiDateField, RuiDateFieldElement } from '../date-field';
import { RuiDateRangePicker, RuiDateRangePickerElement } from '../date-range-picker';

void RuiFieldElement;
void RuiCheckboxGroupElement;
void RuiRadioGroupElement;
void RuiTagGroupElement;
void RuiCheckboxElement;
void RuiSelectElement;
void RuiDateFieldElement;
void RuiDateRangePickerElement;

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
		[
			'rui-field',
			'rui-checkbox',
			'rui-checkbox-group',
			'rui-radio-group',
			'rui-tag-group',
			'rui-select',
			'rui-date-input',
			'rui-date-field',
			'rui-date-range-picker',
		].map((tag) => customElements.whenDefined(tag)),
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
	it('puts no aria-invalid on its list or tags and describes the list with the error', async () => {
		const { host } = await mount(
			<RuiField error="Pick one">
				<RuiLabel>Pets</RuiLabel>
				<RuiTagGroup name="pets" tags={OPTIONS} />
				<RuiFieldError />
			</RuiField>,
		);

		const list = host.querySelector<HTMLElement>('[data-tag-list]')!;
		const error = host.querySelector('[data-rui-field-error]')!;
		expect(list.getAttribute('role')).toBe('list');
		expect(list.hasAttribute('aria-invalid')).toBe(false);
		expect(list.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
		for (const tag of host.querySelectorAll('[data-tag]')) {
			expect(tag.hasAttribute('aria-invalid')).toBe(false);
		}
	});
});

function segments(host: HTMLElement): HTMLElement[] {
	return Array.from(host.querySelectorAll<HTMLElement>('[data-date-segment]'));
}

function dateRoots(host: HTMLElement): HTMLElement[] {
	return Array.from(host.querySelectorAll<HTMLElement>('rui-date-input [data-ref="root"]'));
}

const DATE_CONTROLS = [
	{ name: 'rui-date-input', inputs: 1, view: () => <RuiDateInput name="day" locale="en-US" /> },
	{ name: 'rui-date-field', inputs: 1, view: () => <RuiDateField name="day" locale="en-US" /> },
	{ name: 'rui-date-range-picker', inputs: 2, view: () => <RuiDateRangePicker name="trip" locale="en-US" /> },
];

describe.each(DATE_CONTROLS)('an invalid $name in a field', ({ inputs: inputCount, view }) => {
	const dateView = (invalid: boolean) => (
		<RuiField error={invalid ? 'Pick a date' : undefined}>
			<RuiLabel>Date</RuiLabel>
			{view()}
			<RuiFieldError />
		</RuiField>
	);

	it('marks each segment invalid and not the group root', async () => {
		const { host } = await mount(dateView(true));

		expect(segments(host)).toHaveLength(3 * inputCount);
		for (const segment of segments(host)) {
			expect(segment.getAttribute('aria-invalid')).toBe('true');
		}
		expect(dateRoots(host)).toHaveLength(inputCount);
		for (const root of dateRoots(host)) {
			expect(root.getAttribute('role')).toBe('group');
			expect(root.hasAttribute('aria-invalid')).toBe(false);
			expect(root.getAttribute('aria-describedby')).toBe(host.querySelector('[data-rui-field-error]')!.id);
		}
	});

	it('keeps aria-invalid on segments the date input renders again', async () => {
		const { host } = await mount(dateView(true));

		for (const input of host.querySelectorAll<RuiDateInputElement>('rui-date-input')) {
			input.value = '2026-08-20';
		}
		await settled();

		expect(segments(host).map((segment) => segment.textContent)).toContain('20');
		for (const segment of segments(host)) {
			expect(segment.getAttribute('aria-invalid')).toBe('true');
		}
	});

	it('removes aria-invalid from every segment when the error clears', async () => {
		const { host, field } = await mount(dateView(true));

		field.error = '';
		await settled();

		for (const segment of segments(host)) {
			expect(segment.hasAttribute('aria-invalid')).toBe(false);
		}
		for (const root of dateRoots(host)) {
			expect(root.hasAttribute('aria-invalid')).toBe(false);
		}
	});
});

describe('a date input outside a field', () => {
	it('puts no aria-invalid on its segments', async () => {
		const { host } = await mount(<RuiDateInput locale="en-US" />);

		expect(segments(host)).toHaveLength(3);
		for (const segment of segments(host)) {
			expect(segment.hasAttribute('aria-invalid')).toBe(false);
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

describe('a required field whose target does not support aria-required', () => {
	it.each([
		['checkbox group', <RuiCheckboxGroup name="pets" options={OPTIONS} />],
		['tag group', <RuiTagGroup name="pets" tags={OPTIONS} />],
	])('writes it nowhere on a %s', async (_control, control) => {
		const { host } = await mount(
			<RuiField required>
				<RuiLabel>Pets</RuiLabel>
				{control}
			</RuiField>,
		);

		expect(host.querySelector('[aria-required]')).toBeNull();
	});

	it.each([
		['date input', <RuiDateInput name="day" />],
		['date field', <RuiDateField name="day" />],
		['date range picker', <RuiDateRangePicker name="stay" />],
	])('marks each segment of a %s and not the segment groups', async (_control, control) => {
		const { host } = await mount(
			<RuiField required>
				<RuiLabel>Day</RuiLabel>
				{control}
			</RuiField>,
		);

		const segments = Array.from(host.querySelectorAll('[data-date-segment]'));
		expect(segments.length).toBeGreaterThanOrEqual(3);
		expect(segments.map((segment) => segment.getAttribute('aria-required'))).toEqual(segments.map(() => 'true'));
		expect(host.querySelector('[role="group"][aria-required]')).toBeNull();
	});
});

describe.each(['group', 'list'])('fieldAria on a %s target', (role) => {
	const field: FieldContextValue = {
		controlId: 'code',
		descriptionId: '',
		errorId: '',
		labelId: '',
		describedBy: '',
		invalid: true,
		required: true,
	};

	it('carries neither aria-invalid nor aria-required, spread or bound', () => {
		const bound = fieldAriaBindings('input', role)
			.filter(
				(binding) => 'attr' in binding && (binding.attr === 'aria-invalid' || binding.attr === 'aria-required'),
			)
			.map((binding) => binding.map?.(field));

		expect(Object.keys(fieldAria(field, role)).sort()).toEqual(['data-rui-field-managed', 'id']);
		expect(bound).toEqual([undefined, undefined]);
	});
});
