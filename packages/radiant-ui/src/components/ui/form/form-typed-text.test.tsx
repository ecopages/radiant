import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiForm } from './form';
import { RuiForm as RuiFormElement } from './form.script';
import { RuiField } from '../field';
import { RuiField as RuiFieldElement } from '../field/field.script';
import { RuiInput } from '../input';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from '../checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiSwitch } from '../switch';
import { RuiSwitch as RuiSwitchElement } from '../switch/switch.script';
import { RuiNumberField, RuiNumberFieldGroup, RuiNumberFieldInput } from '../number-field';
import { RuiNumberField as RuiNumberFieldElement } from '../number-field/number-field.script';
import { RuiSlider, RuiSliderElement } from '../slider';
import { RuiDateInput, RuiDateInputElement } from '../date-input';
import { RuiKnob, RuiKnobElement } from '../knob';
import {
	RuiSelect,
	RuiSelectControl,
	RuiSelectElement,
	RuiSelectListbox,
	RuiSelectSearch,
	RuiSelectToggle,
	RuiSelectTrigger,
	RuiSelectValue,
} from '../select';
import { RuiAutocomplete, RuiAutocompleteCollection } from '../autocomplete';
import { RuiDateField, RuiDateFieldElement } from '../date-field';
import { RuiDateRangePicker, RuiDateRangePickerElement } from '../date-range-picker';
import { RuiCombobox, RuiComboboxControl, RuiComboboxElement, RuiComboboxListbox } from '../combobox';
import { RuiListbox, RuiListboxElement, RuiListboxOption } from '../listbox';
import { RuiTagGroup, RuiTagGroupElement } from '../tag-group';
import { RuiRadioGroup } from '../radio-group';
import { RuiRadioGroup as RuiRadioGroupElement } from '../radio-group/radio-group.script';
import { FormStore } from '@/lib/form/form-store';
import { announceControlConnect, registerFieldControl } from '@/lib/form/control-protocol';
import type { FormContextValue } from '@/lib/form/form-context';
import type { FormStateStore, FormStateStoreSnapshot } from '@/lib/form/form-state-store';

void RuiFormElement;
void RuiFieldElement;
void RuiCheckboxElement;
void RuiNumberFieldElement;
void RuiRadioGroupElement;
void RuiCheckboxGroupElement;
void RuiSwitchElement;
void RuiSliderElement;
void RuiDateInputElement;
void RuiDateFieldElement;
void RuiDateRangePickerElement;
void RuiKnobElement;
void RuiSelectElement;
void RuiComboboxElement;
void RuiListboxElement;
void RuiTagGroupElement;

type StoreKind = 'own' | 'injected';

type Recorded = { values: Record<string, unknown>; writes: string[]; store: FormStateStore };

/** A flat host store that records which paths were written as changes. */
function createRecordingStore(initial: Record<string, unknown>): Recorded {
	const recorded: Recorded = { values: { ...initial }, writes: [], store: undefined as never };
	const listeners = new Set<() => void>();
	let snapshot: FormStateStoreSnapshot = { values: { ...recorded.values }, errors: {}, warnings: {} };
	recorded.store = {
		getValue: (path) => recorded.values[path],
		setValue(path, value) {
			recorded.writes.push(path);
			recorded.values[path] = value;
			snapshot = { values: { ...recorded.values }, errors: {}, warnings: {} };
			for (const listener of [...listeners]) listener();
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
	return recorded;
}

async function settle(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	await new Promise((resolve) => setTimeout(resolve, 0));
}

const cleanups: Array<() => void> = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) {
		cleanup();
	}
});

type Mounted = {
	host: HTMLElement;
	form: RuiFormElement;
	recorded: Recorded | undefined;
	submit(): Promise<Record<string, unknown> | undefined>;
	/** Whether the store holds the path as a change the user made. */
	isDirty(path: string): boolean;
};

/**
 * Mounts the form first, then builds the fields detached, so their markup is not upgraded yet, lets `edit` type into
 * it, and connects it, as a visitor typing into server-rendered markup before the scripts loaded. The store is
 * connected before the fields register.
 *
 * @remarks With `hostsFirst`, the edited markup connects outside the form before it moves in, so its control hosts
 * upgrade and run their first sync before any field registers, as when a host's script loads before the form's.
 * `afterUpgrade` then runs on the upgraded markup, as the browser restoring a host does.
 */
async function mountTyped(
	kind: StoreKind,
	initial: Record<string, unknown>,
	content: JsxRenderable,
	edit?: (host: HTMLElement) => void,
	{ hostsFirst = false, afterUpgrade }: { hostsFirst?: boolean; afterUpgrade?: (host: HTMLElement) => void } = {},
): Promise<Mounted> {
	const host = document.createElement('div');
	document.body.append(host);
	const recorded = kind === 'injected' ? createRecordingStore(initial) : undefined;
	let submitted: Record<string, unknown> | undefined;
	const root = createRoot(host);
	root.render(
		<RuiForm
			defaultValues={kind === 'own' ? initial : undefined}
			onSubmit={(values) => {
				submitted = values;
			}}
		/>,
	);
	const fieldsHost = document.createElement('div');
	const fieldsRoot = createRoot(fieldsHost);
	cleanups.push(() => {
		fieldsRoot.unmount();
		root.unmount();
		host.remove();
	});
	await customElements.whenDefined('rui-form');
	await settle();
	const form = host.querySelector('rui-form') as RuiFormElement;
	if (recorded) {
		form.connect(recorded.store);
	}
	fieldsRoot.render(content);
	edit?.(fieldsHost);
	if (hostsFirst) {
		document.body.append(fieldsHost);
		await settle();
		afterUpgrade?.(fieldsHost);
	}
	query<HTMLElement>(host, 'form').append(...fieldsHost.childNodes);
	fieldsHost.remove();
	await settle();
	return {
		host,
		form,
		recorded,
		async submit() {
			submitted = undefined;
			(host.querySelector('form') as HTMLFormElement).requestSubmit();
			await settle();
			return submitted;
		},
		isDirty(path) {
			if (recorded) {
				return recorded.writes.includes(path);
			}
			const context = (
				form as unknown as { formProvider: { getContext(): FormContextValue } }
			).formProvider.getContext();
			return (context.store as FormStore).dirty[path] === true;
		},
	};
}

function query<T extends Element>(host: HTMLElement, selector: string): T {
	const found = host.querySelector<T>(selector);
	if (!found) throw new Error(`missing ${selector}`);
	return found;
}

const STORES: StoreKind[] = ['own', 'injected'];

/**
 * A host that reports its value with its own `input` and `change` events and wraps one native input, as a masked text
 * host from a downstream renderer does.
 */
if (!customElements.get('x-masked-host')) {
	customElements.define('x-masked-host', class extends HTMLElement {});
}
registerFieldControl('x-masked-host', {
	read: (host) => host.querySelector('input')?.value ?? '',
	write: (host, value) => {
		const input = host.querySelector('input');
		if (input) {
			input.value = String(value ?? '');
		}
	},
});

describe.each(STORES)('typed text over server markup, %s store', (kind) => {
	it('publishes text typed into a RuiInput instead of seeding the store value over it', async () => {
		const mounted = await mountTyped(
			kind,
			{ title: 'from the store' },
			<RuiField>
				<RuiInput name="title" value="server" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'typed';
			},
		);

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('typed');
		expect(mounted.isDirty('title')).toBe(true);
		expect(await mounted.submit()).toMatchObject({ title: 'typed' });
	});

	it('publishes text typed into a native input inside a field', async () => {
		const mounted = await mountTyped(
			kind,
			{ title: 'from the store' },
			<RuiField>
				<input name="title" data-rui-control value="server" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'typed';
			},
		);

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('typed');
		expect(await mounted.submit()).toMatchObject({ title: 'typed' });
	});

	it('still seeds a control the visitor did not edit', async () => {
		const mounted = await mountTyped(
			kind,
			{ title: 'from the store' },
			<RuiField>
				<RuiInput name="title" value="server" />
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('from the store');
		expect(mounted.isDirty('title')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ title: 'from the store' });
	});

	it('keeps the typed text of a masked input as typed', async () => {
		const mounted = await mountTyped(
			kind,
			{ phone: '' },
			<RuiField>
				<RuiInput name="phone" mask="000-000" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = '123-456';
			},
		);

		expect(await mounted.submit()).toMatchObject({ phone: '123-456' });
	});

	it('publishes text typed into the native input of a host that reports its value with its own events', async () => {
		const mounted = await mountTyped(
			kind,
			{ phone: 'from the store' },
			<RuiField>
				<x-masked-host name="phone">
					<input data-rui-control value="server" />
				</x-masked-host>
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'typed';
			},
		);

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('typed');
		expect(mounted.isDirty('phone')).toBe(true);
		expect(await mounted.submit()).toMatchObject({ phone: 'typed' });
	});

	it('seeds a host that reports its value with its own events when the visitor did not type', async () => {
		const mounted = await mountTyped(
			kind,
			{ phone: 'from the store' },
			<RuiField>
				<x-masked-host name="phone">
					<input data-rui-control value="server" />
				</x-masked-host>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('from the store');
		expect(mounted.isDirty('phone')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ phone: 'from the store' });
	});

	it('publishes text typed into a textarea', async () => {
		const mounted = await mountTyped(
			kind,
			{ notes: 'from the store' },
			<RuiField>
				<textarea name="notes" data-rui-control>
					server
				</textarea>
			</RuiField>,
			(host) => {
				query<HTMLTextAreaElement>(host, 'textarea').value = 'typed';
			},
		);

		expect(await mounted.submit()).toMatchObject({ notes: 'typed' });
		expect(mounted.isDirty('notes')).toBe(true);
	});

	it('publishes a checkbox the visitor toggled', async () => {
		const mounted = await mountTyped(
			kind,
			{ agree: false },
			<RuiField>
				<input type="checkbox" name="agree" data-rui-control />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').checked = true;
			},
		);

		expect(await mounted.submit()).toMatchObject({ agree: true });
		expect(mounted.isDirty('agree')).toBe(true);
	});

	it('seeds a checkbox the visitor did not toggle', async () => {
		const mounted = await mountTyped(
			kind,
			{ subscribed: true },
			<RuiField>
				<input type="checkbox" name="subscribed" data-rui-control />
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input').checked).toBe(true);
		expect(mounted.isDirty('subscribed')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ subscribed: true });
	});

	it('publishes a select the visitor changed', async () => {
		const mounted = await mountTyped(
			kind,
			{ letter: 'a' },
			<RuiField>
				<select name="letter" data-rui-control>
					<option value="a">A</option>
					<option value="b">B</option>
					<option value="c">C</option>
				</select>
			</RuiField>,
			(host) => {
				query<HTMLSelectElement>(host, 'select').value = 'c';
			},
		);

		expect(await mounted.submit()).toMatchObject({ letter: 'c' });
		expect(mounted.isDirty('letter')).toBe(true);
	});

	it('seeds a select the visitor did not touch, though no option is marked selected', async () => {
		const mounted = await mountTyped(
			kind,
			{ size: 'm' },
			<RuiField>
				<select name="size" data-rui-control>
					<option value="s">S</option>
					<option value="m">M</option>
					<option value="l">L</option>
				</select>
			</RuiField>,
		);

		expect(query<HTMLSelectElement>(mounted.host, 'select').value).toBe('m');
		expect(mounted.isDirty('size')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ size: 'm' });
	});

	it('publishes a multiple select the visitor changed', async () => {
		const mounted = await mountTyped(
			kind,
			{ letters: ['a'] },
			<RuiField>
				<select name="letters" multiple data-rui-control>
					<option value="a" selected>
						A
					</option>
					<option value="b">B</option>
				</select>
			</RuiField>,
			(host) => {
				query<HTMLSelectElement>(host, 'select').options[1].selected = true;
			},
		);

		expect(await mounted.submit()).toMatchObject({ letters: ['a', 'b'] });
	});

	it('publishes what the visitor typed into a number field', async () => {
		const mounted = await mountTyped(
			kind,
			{ width: 8 },
			<RuiField>
				<RuiNumberField name="width">
					<RuiNumberFieldGroup>
						<RuiNumberFieldInput value={4} />
					</RuiNumberFieldGroup>
				</RuiNumberField>
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, '[data-number-field-input]').value = '12';
			},
		);

		expect(query<HTMLInputElement>(mounted.host, '[data-number-field-input]').value).toBe('12');
		expect(await mounted.submit()).toMatchObject({ width: 12 });
	});

	it('seeds a number field the visitor did not edit', async () => {
		const mounted = await mountTyped(
			kind,
			{ width: 8 },
			<RuiField>
				<RuiNumberField name="width">
					<RuiNumberFieldGroup>
						<RuiNumberFieldInput value={4} />
					</RuiNumberFieldGroup>
				</RuiNumberField>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, '[data-number-field-input]').value).toBe('8');
		expect(await mounted.submit()).toMatchObject({ width: 8 });
	});

	it('publishes a checkbox host the visitor ticked', async () => {
		const mounted = await mountTyped(
			kind,
			{ agree: false },
			<RuiField>
				<RuiCheckbox name="agree" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input[type="checkbox"]').checked = true;
			},
		);

		expect(await mounted.submit()).toMatchObject({ agree: true });
	});

	it('seeds a checkbox host the visitor did not tick', async () => {
		const mounted = await mountTyped(
			kind,
			{ terms: true },
			<RuiField>
				<RuiCheckbox name="terms" />
			</RuiField>,
		);

		expect(await mounted.submit()).toMatchObject({ terms: true });
	});

	it('publishes a switch the visitor flipped', async () => {
		const mounted = await mountTyped(
			kind,
			{ alerts: false },
			<RuiField>
				<RuiSwitch name="alerts" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input[type="checkbox"]').checked = true;
			},
		);

		expect(await mounted.submit()).toMatchObject({ alerts: true });
	});

	it.each([
		{ label: 'switch', checked: false, render: (on: boolean) => <RuiSwitch name="pick" checked={on} /> },
		{ label: 'switch', checked: true, render: (on: boolean) => <RuiSwitch name="pick" checked={on} /> },
		{ label: 'checkbox', checked: false, render: (on: boolean) => <RuiCheckbox name="pick" checked={on} /> },
		{ label: 'checkbox', checked: true, render: (on: boolean) => <RuiCheckbox name="pick" checked={on} /> },
	])(
		'publishes a $label flipped from checked=$checked that upgraded before its field registered',
		async ({ checked, render }) => {
			const mounted = await mountTyped(
				kind,
				{ pick: checked },
				<RuiField>{render(checked)}</RuiField>,
				(host) => {
					query<HTMLInputElement>(host, 'input[type="checkbox"]').checked = !checked;
				},
				{ hostsFirst: true },
			);

			expect(query<HTMLInputElement>(mounted.host, 'input[type="checkbox"]').checked).toBe(!checked);
			expect(await mounted.submit()).toMatchObject({ pick: !checked });
		},
	);

	it('publishes the boxes the visitor ticked in a checkbox group, keeping the ones its value holds', async () => {
		const mounted = await mountTyped(
			kind,
			{ tags: ['a'] },
			<RuiField>
				<RuiCheckboxGroup name="tags" value={['a']}>
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
						<RuiCheckbox value="b" />
						<RuiCheckbox value="c" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input[value="c"]').checked = true;
			},
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="c"]').checked).toBe(true);
		expect(await mounted.submit()).toMatchObject({ tags: ['a', 'c'] });
		expect(mounted.isDirty('tags')).toBe(true);
	});

	it('seeds a checkbox group the visitor did not touch from the store', async () => {
		const mounted = await mountTyped(
			kind,
			{ tags: ['b'] },
			<RuiField>
				<RuiCheckboxGroup name="tags">
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
						<RuiCheckbox value="b" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(query<HTMLInputElement>(mounted.host, 'input[value="a"]').checked).toBe(false);
		expect(mounted.isDirty('tags')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ tags: ['b'] });
	});

	it('seeds a checkbox group whose own value differs from the store when the visitor did not touch it', async () => {
		const mounted = await mountTyped(
			kind,
			{ tags: ['b'] },
			<RuiField>
				<RuiCheckboxGroup name="tags" value={['a']}>
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
						<RuiCheckbox value="b" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(mounted.isDirty('tags')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ tags: ['b'] });
	});

	it('publishes a box ticked before it joined a checkbox group that was already connected', async () => {
		const mounted = await mountTyped(
			kind,
			{ tags: ['a'] },
			<RuiField>
				<RuiCheckboxGroup name="tags">
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>,
		);
		const lateHost = document.createElement('div');
		const lateRoot = createRoot(lateHost);
		cleanups.push(() => lateRoot.unmount());
		lateRoot.render(<RuiCheckbox value="z" />);
		query<HTMLInputElement>(lateHost, 'input').checked = true;

		query<HTMLElement>(mounted.host, '[data-checkbox-group-root]').append(...lateHost.childNodes);
		await settle();

		expect(await mounted.submit()).toMatchObject({ tags: ['a', 'z'] });
	});

	it('publishes the radio the visitor picked', async () => {
		const mounted = await mountTyped(
			kind,
			{ plan: 'a' },
			<RuiField>
				<RuiRadioGroup
					name="plan"
					options={[
						{ value: 'a', label: 'A' },
						{ value: 'b', label: 'B' },
					]}
				/>
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input[value="b"]').checked = true;
			},
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(await mounted.submit()).toMatchObject({ plan: 'b' });
		expect(mounted.isDirty('plan')).toBe(true);
	});

	it('seeds a radio group the visitor did not touch from the store', async () => {
		const mounted = await mountTyped(
			kind,
			{ plan: 'b' },
			<RuiField>
				<RuiRadioGroup
					name="plan"
					options={[
						{ value: 'a', label: 'A' },
						{ value: 'b', label: 'B' },
					]}
				/>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(mounted.isDirty('plan')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ plan: 'b' });
	});

	it('seeds a radio group whose own value differs from the store when the visitor did not touch it', async () => {
		const mounted = await mountTyped(
			kind,
			{ plan: 'b' },
			<RuiField>
				<RuiRadioGroup
					name="plan"
					value="a"
					options={[
						{ value: 'a', label: 'A' },
						{ value: 'b', label: 'B' },
					]}
				/>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(mounted.isDirty('plan')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ plan: 'b' });
	});

	it('seeds a control that appears after hydration with its server default', async () => {
		const mounted = await mountTyped(
			kind,
			{ title: 'from the store', late: 'late store' },
			<RuiField>
				<RuiInput name="title" />
			</RuiField>,
		);
		const late = document.createElement('div');
		late.innerHTML = '<rui-field><input name="late" data-rui-control value="server"></rui-field>';
		query<HTMLElement>(mounted.host, 'form').append(late);
		await settle();

		expect(query<HTMLInputElement>(late, 'input').value).toBe('late store');
	});

	it('keeps the store value over a control a store write already filled', async () => {
		const mounted = await mountTyped(
			kind,
			{ title: 'first' },
			<RuiField>
				<RuiInput name="title" />
			</RuiField>,
		);
		const input = query<HTMLInputElement>(mounted.host, 'input');
		expect(input.value).toBe('first');

		const form = mounted.form;
		const next = createRecordingStore({ title: 'second' });
		form.connect(next.store);
		await settle();

		expect(input.value).toBe('second');
		expect(next.writes).toEqual([]);
	});
});

describe.each(STORES)('a control the form wrote and that moves to another field, %s store', (kind) => {
	it('is seeded at its new field, not adopted as an edit', async () => {
		const mounted = await mountTyped(
			kind,
			{ width: 8, depth: 3 },
			<>
				<RuiField data-slot="from">
					<RuiNumberField name="width">
						<RuiNumberFieldGroup>
							<RuiNumberFieldInput value={4} />
						</RuiNumberFieldGroup>
					</RuiNumberField>
				</RuiField>
				<RuiField data-slot="to" />
			</>,
		);
		const numberField = query<HTMLElement>(mounted.host, 'rui-number-field');
		const input = query<HTMLInputElement>(numberField, '[data-number-field-input]');
		expect(input.value).toBe('8');

		numberField.remove();
		numberField.setAttribute('name', 'depth');
		query<HTMLElement>(mounted.host, '[data-slot="to"]').append(numberField);
		await settle();

		expect(input.value).toBe('3');
		expect(mounted.isDirty('depth')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ depth: 3 });
	});
});

type RestoredHost = {
	tag: string;
	store: Record<string, unknown>;
	render: () => JsxRenderable;
	restored: string;
	/** What the form holds for the host, restored or seeded. */
	published: unknown;
	seeded: unknown;
};

const RESTORE_OPTIONS = [
	{ value: 'news', label: 'News' },
	{ value: 'travel', label: 'Travel' },
];

const RESTORED_HOSTS: RestoredHost[] = [
	{
		tag: 'rui-slider',
		store: { pick: [10] },
		render: () => <RuiSlider name="pick" value={5} min={0} max={100} />,
		restored: '42',
		published: [42],
		seeded: [10],
	},
	{
		tag: 'rui-date-input',
		store: { pick: '2026-01-01' },
		render: () => <RuiDateInput name="pick" />,
		restored: '2026-08-20',
		published: '2026-08-20',
		seeded: '2026-01-01',
	},
	{
		tag: 'rui-knob',
		store: { pick: 10 },
		render: () => <RuiKnob name="pick" value={5} min={0} max={100} />,
		restored: '42',
		published: 42,
		seeded: 10,
	},
	{
		tag: 'rui-select',
		store: { pick: ['news'] },
		render: () => <RuiSelect name="pick" options={RESTORE_OPTIONS} />,
		restored: 'travel',
		published: ['travel'],
		seeded: ['news'],
	},
	{
		tag: 'rui-combobox',
		store: { pick: ['news'] },
		render: () => <RuiCombobox name="pick" options={RESTORE_OPTIONS} />,
		restored: 'travel',
		published: ['travel'],
		seeded: ['news'],
	},
	{
		tag: 'rui-listbox',
		store: { pick: ['news'] },
		render: () => <RuiListbox name="pick" options={RESTORE_OPTIONS} />,
		restored: 'travel',
		published: ['travel'],
		seeded: ['news'],
	},
	{
		tag: 'rui-tag-group',
		store: { pick: ['news'] },
		render: () => <RuiTagGroup name="pick" tags={RESTORE_OPTIONS} />,
		restored: 'travel',
		published: ['travel'],
		seeded: ['news'],
	},
];

type OwnedInputHost = {
	name: string;
	store: Record<string, unknown>;
	render: () => JsxRenderable;
	seeded: unknown;
	edit?: (host: HTMLElement) => void;
};

const OWNED_INPUT_HOSTS: OwnedInputHost[] = [
	{
		name: 'a combobox that shows its selected label in its query input',
		store: { pick: ['travel'] },
		render: () => <RuiCombobox name="pick" value="news" options={RESTORE_OPTIONS} />,
		seeded: ['travel'],
	},
	{
		name: 'a select with a search input',
		store: { pick: ['travel'] },
		render: () => (
			<RuiSelect name="pick" value="news">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue />
					</RuiSelectTrigger>
					<RuiSelectToggle />
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiAutocomplete>
						<RuiSelectSearch aria-label="Search" />
						<RuiAutocompleteCollection>
							<RuiListbox embedded>
								<RuiListboxOption value="news">News</RuiListboxOption>
								<RuiListboxOption value="travel">Travel</RuiListboxOption>
							</RuiListbox>
						</RuiAutocompleteCollection>
					</RuiAutocomplete>
				</RuiSelectListbox>
			</RuiSelect>
		),
		seeded: ['travel'],
	},
	{
		name: 'a multiple combobox whose query the visitor typed',
		store: { pick: ['news'] },
		render: () => <RuiCombobox name="pick" selectionMode="multiple" options={RESTORE_OPTIONS} />,
		seeded: ['news'],
		edit: (host) => {
			query<HTMLInputElement>(host, '[data-combobox-input]').value = 'tra';
		},
	},
	{
		name: 'a combobox whose query is a RuiInput the visitor typed into',
		store: { pick: ['news'] },
		render: () => (
			<RuiCombobox name="pick" selectionMode="multiple">
				<RuiComboboxControl>
					<RuiInput data-combobox-input data-autocomplete-input />
				</RuiComboboxControl>
				<RuiComboboxListbox>
					<RuiListbox embedded>
						<RuiListboxOption value="news">News</RuiListboxOption>
						<RuiListboxOption value="travel">Travel</RuiListboxOption>
					</RuiListbox>
				</RuiComboboxListbox>
			</RuiCombobox>
		),
		seeded: ['news'],
		edit: (host) => {
			query<HTMLInputElement>(host, '[data-combobox-input]').value = 'tra';
		},
	},
	{
		name: 'a select whose search input is authored with text',
		store: { pick: ['travel'] },
		render: () => (
			<RuiSelect name="pick" value="news">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue />
					</RuiSelectTrigger>
					<RuiSelectToggle />
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiAutocomplete>
						<RuiSelectSearch aria-label="Search" value="tra" />
						<RuiAutocompleteCollection>
							<RuiListbox embedded>
								<RuiListboxOption value="news">News</RuiListboxOption>
								<RuiListboxOption value="travel">Travel</RuiListboxOption>
							</RuiListbox>
						</RuiAutocompleteCollection>
					</RuiAutocomplete>
				</RuiSelectListbox>
			</RuiSelect>
		),
		seeded: ['travel'],
	},
	{
		name: 'a date field',
		store: { pick: '2026-01-01' },
		render: () => <RuiDateField name="pick" value="2026-08-20" locale="en-US" />,
		seeded: '2026-01-01',
	},
	{
		name: 'a date range picker',
		store: { pick: '2026-01-01/2026-01-05' },
		render: () => <RuiDateRangePicker name="pick" value="2026-08-20/2026-08-25" locale="en-US" />,
		seeded: '2026-01-01/2026-01-05',
	},
];

describe.each(STORES)('a host with native inputs that are not its value, %s store', (kind) => {
	it.each(OWNED_INPUT_HOSTS)('seeds $name', async ({ store, render, seeded, edit }) => {
		const mounted = await mountTyped(kind, store, <RuiField>{render()}</RuiField>, edit, {
			hostsFirst: true,
		});

		expect(mounted.isDirty('pick')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ pick: seeded });
	});
});

describe.each(STORES)('a field that registers before its host upgrades, %s store', (kind) => {
	const SelectHost = `x-late-select-${kind}` as 'x-late-select-own';
	const MaskedHost = `x-late-masked-${kind}` as 'x-late-masked-own';

	it('seeds a form-associated host whose consumer query input was typed into', async () => {
		registerFieldControl(SelectHost, {
			read: (host) => host.getAttribute('data-value')?.split(',') ?? [],
			write: (host, value) => host.setAttribute('data-value', String(value)),
		});
		const mounted = await mountTyped(
			kind,
			{ pick: ['travel'] },
			<RuiField>
				<SelectHost name="pick" data-value="news">
					<input data-rui-control />
				</SelectHost>
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'tra';
			},
		);
		customElements.define(
			SelectHost,
			class extends HTMLElement {
				static formAssociated = true;
				connectedCallback() {
					announceControlConnect(this);
				}
			},
		);
		await settle();

		expect(mounted.isDirty('pick')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ pick: ['travel'] });
	});

	it('adopts the marked input of a host that is not form-associated once it upgrades', async () => {
		registerFieldControl(MaskedHost, {
			read: (host) => host.querySelector('input')?.value ?? '',
			write: (host, value) => host.setAttribute('data-value', String(value)),
		});
		const mounted = await mountTyped(
			kind,
			{ phone: 'from the store' },
			<RuiField>
				<MaskedHost name="phone">
					<input data-rui-control value="server" />
				</MaskedHost>
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'typed';
			},
		);
		customElements.define(
			MaskedHost,
			class extends HTMLElement {
				connectedCallback() {
					announceControlConnect(this);
				}
			},
		);
		await settle();

		expect(mounted.isDirty('phone')).toBe(true);
		expect(await mounted.submit()).toMatchObject({ phone: 'typed' });
	});
});

type RestorableHost = HTMLElement & { formStateRestoreCallback(state: string, mode: 'restore' | 'autocomplete'): void };

describe.each(STORES)('a host the browser restored before its field registered, %s store', (kind) => {
	describe.each(RESTORED_HOSTS)('$tag', ({ tag, store, render, restored, published, seeded }) => {
		it('publishes the restored value instead of seeding the store value over it', async () => {
			const mounted = await mountTyped(kind, store, <RuiField>{render()}</RuiField>, undefined, {
				hostsFirst: true,
				afterUpgrade: (host) => query<RestorableHost>(host, tag).formStateRestoreCallback(restored, 'restore'),
			});

			expect(mounted.isDirty('pick')).toBe(true);
			expect(await mounted.submit()).toMatchObject({ pick: published });
		});

		it('seeds a host the browser did not restore', async () => {
			const mounted = await mountTyped(kind, store, <RuiField>{render()}</RuiField>, undefined, {
				hostsFirst: true,
			});

			expect(mounted.isDirty('pick')).toBe(false);
			expect(await mounted.submit()).toMatchObject({ pick: seeded });
		});
	});
});

describe.each(STORES)('a host the browser restored after the form seeded it, %s store', (kind) => {
	it('publishes the restored value when the control connect refresh runs', async () => {
		const mounted = await mountTyped(
			kind,
			{ pick: '2026-01-01' },
			<RuiField>
				<RuiDateInput name="pick" />
			</RuiField>,
		);
		const date = query<RestorableHost>(mounted.host, 'rui-date-input');
		expect(mounted.isDirty('pick')).toBe(false);

		date.formStateRestoreCallback('2026-08-20', 'restore');
		announceControlConnect(date);
		await settle();

		expect(await mounted.submit()).toMatchObject({ pick: '2026-08-20' });
		expect(mounted.isDirty('pick')).toBe(true);
	});
});

describe('a restored host and the reset of its form', () => {
	it('returns to the store default and is no longer read as restored', async () => {
		const mounted = await mountTyped(
			'own',
			{ pick: '2026-01-01' },
			<RuiField>
				<RuiDateInput name="pick" />
			</RuiField>,
			undefined,
			{
				hostsFirst: true,
				afterUpgrade: (host) =>
					query<RestorableHost>(host, 'rui-date-input').formStateRestoreCallback('2026-08-20', 'restore'),
			},
		);
		const date = query<RestorableHost>(mounted.host, 'rui-date-input');
		expect(await mounted.submit()).toMatchObject({ pick: '2026-08-20' });

		query<HTMLFormElement>(mounted.host, 'form').reset();
		await settle();

		expect(date.matches(':state(restored)')).toBe(false);
		expect(await mounted.submit()).toMatchObject({ pick: '2026-01-01' });
	});
});

describe('typed text and a store connected after the fields registered', () => {
	it('publishes text typed before registration to the store connected afterwards', async () => {
		const mounted = await mountTyped(
			'own',
			{ title: 'from the form' },
			<RuiField>
				<RuiInput name="title" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'typed';
			},
		);
		const injected = createRecordingStore({ title: 'from the host store' });

		mounted.form.connect(injected.store);
		await settle();

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('typed');
		expect(injected.values.title).toBe('typed');
		expect(injected.writes).toEqual(['title']);
	});

	it('writes the new store over a control the form had already written', async () => {
		const mounted = await mountTyped(
			'own',
			{ title: 'from the form' },
			<RuiField>
				<RuiInput name="title" />
			</RuiField>,
		);
		const injected = createRecordingStore({ title: 'from the host store' });

		mounted.form.connect(injected.store);
		await settle();

		expect(query<HTMLInputElement>(mounted.host, 'input').value).toBe('from the host store');
		expect(injected.writes).toEqual([]);
	});
});

describe('a control the visitor edited and the form never wrote, renamed afterwards', () => {
	it('rebinds to the new path and is seeded from the supplied store there, writing nothing', async () => {
		const mounted = await mountTyped(
			'injected',
			{ first: 'store first', second: 'store second' },
			<RuiField>
				<RuiInput name="first" value="server" />
			</RuiField>,
			(host) => {
				query<HTMLInputElement>(host, 'input').value = 'typed';
			},
		);
		const input = query<HTMLInputElement>(mounted.host, 'input');
		expect(mounted.recorded?.writes).toEqual(['first']);

		input.name = 'second';
		await settle();

		expect(mounted.recorded?.writes).toEqual(['first']);
		expect(input.value).toBe('store second');
	});
});

describe.each([
	{ tag: 'rui-checkbox', render: () => <RuiCheckbox name="pick" /> },
	{ tag: 'rui-switch', render: () => <RuiSwitch name="pick" /> },
])('a $tag reconnected after a write while it was disconnected', ({ tag, render }) => {
	it('keeps the checked state written while it was disconnected', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(render());
		cleanups.push(() => {
			root.unmount();
			host.remove();
		});
		await settle();
		const control = query<HTMLElement & { checked: boolean }>(host, tag);
		control.checked = true;
		await settle();
		expect(query<HTMLInputElement>(host, 'input').checked).toBe(true);

		control.remove();
		control.checked = false;
		host.append(control);
		await settle();

		expect(control.checked).toBe(false);
		expect(query<HTMLInputElement>(host, 'input').checked).toBe(false);
	});
});

describe.each(STORES)('a group rendered in the browser with its own value, %s store', (kind) => {
	async function mountDirect(initial: Record<string, unknown>, content: JsxRenderable) {
		const host = document.createElement('div');
		document.body.append(host);
		const recorded = kind === 'injected' ? createRecordingStore(initial) : undefined;
		let submitted: Record<string, unknown> | undefined;
		const root = createRoot(host);
		root.render(
			<RuiForm
				defaultValues={kind === 'own' ? initial : undefined}
				ref={(form) => (form && recorded ? form.connect(recorded.store) : undefined)}
				onSubmit={(values) => {
					submitted = values;
				}}
			>
				{content}
			</RuiForm>,
		);
		cleanups.push(() => {
			root.unmount();
			host.remove();
		});
		await settle();
		(host.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();
		return { host, submitted, recorded };
	}

	it('seeds a radio group from the store, not from the value it was rendered with', async () => {
		const mounted = await mountDirect(
			{ plan: 'b' },
			<RuiField>
				<RuiRadioGroup
					name="plan"
					value="a"
					options={[
						{ value: 'a', label: 'A' },
						{ value: 'b', label: 'B' },
					]}
				/>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(mounted.submitted).toMatchObject({ plan: 'b' });
		expect(mounted.recorded?.writes ?? []).toEqual([]);
	});

	it('seeds a checkbox group from the store, not from the value it was rendered with', async () => {
		const mounted = await mountDirect(
			{ tags: ['b'] },
			<RuiField>
				<RuiCheckboxGroup name="tags" value={['a']}>
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
						<RuiCheckbox value="b" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>,
		);

		expect(query<HTMLInputElement>(mounted.host, 'input[value="b"]').checked).toBe(true);
		expect(mounted.submitted).toMatchObject({ tags: ['b'] });
		expect(mounted.recorded?.writes ?? []).toEqual([]);
	});
});
