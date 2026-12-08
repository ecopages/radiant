import { afterEach, describe, expect, it, vi } from 'vitest';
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
import { RuiNumberField, RuiNumberFieldGroup, RuiNumberFieldInput } from '../number-field';
import { RuiNumberField as RuiNumberFieldElement } from '../number-field/number-field.script';
import { RuiRadioGroup } from '../radio-group';
import { RuiRadioGroup as RuiRadioGroupElement } from '../radio-group/radio-group.script';
import { RuiSwitch } from '../switch';
import { RuiSwitch as RuiSwitchElement } from '../switch/switch.script';
import { RuiDateField as RuiDateFieldElement } from '../date-field/date-field.script';
import { RuiDateRangePicker as RuiDateRangePickerElement } from '../date-range-picker/date-range-picker.script';
import { FormStore } from '@/lib/form/form-store';
import type { FormContextValue } from '@/lib/form/form-context';
import type { FormStateStore, FormStateStoreSnapshot, NativeValidity } from '@/lib/form/form-state-store';

void RuiFormElement;
void RuiFieldElement;
void RuiCheckboxElement;
void RuiCheckboxGroupElement;
void RuiNumberFieldElement;
void RuiRadioGroupElement;
void RuiSwitchElement;
void RuiDateFieldElement;
void RuiDateRangePickerElement;

type StoreKind = 'own' | 'injected';

type Recorded = {
	values: Record<string, unknown>;
	reports: Array<Record<string, NativeValidity | null>>;
	store: FormStateStore;
};

/** A flat host store that keeps the values it was given and every native fact reported to it. */
function createRecordingStore(initial: Record<string, unknown>): Recorded {
	const recorded: Recorded = { values: { ...initial }, reports: [], store: undefined as never };
	const listeners = new Set<() => void>();
	let snapshot: FormStateStoreSnapshot = { values: { ...recorded.values }, errors: {}, warnings: {} };
	recorded.store = {
		getValue: (path) => recorded.values[path],
		setValue(path, value) {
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
		reportNative(facts) {
			recorded.reports.push(facts);
		},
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
	vi.restoreAllMocks();
});

type Mounted = {
	host: HTMLElement;
	recorded: Recorded | undefined;
	/** The names the form holds a registration under. */
	names(): string[];
	/** The form's own store, `undefined` while a host store is connected. */
	own(): FormStore | undefined;
	submit(): Promise<Record<string, unknown> | undefined>;
};

async function mountForm(kind: StoreKind, initial: Record<string, unknown>, content: JsxRenderable): Promise<Mounted> {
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
	await customElements.whenDefined('rui-form');
	await settle();
	const form = host.querySelector('rui-form') as RuiFormElement;
	const context = () =>
		(form as unknown as { formProvider: { getContext(): FormContextValue } }).formProvider.getContext();
	return {
		host,
		recorded,
		names: () => Object.keys(context().fields).sort(),
		own: () => (recorded ? undefined : (context().store as FormStore)),
		async submit() {
			submitted = undefined;
			(host.querySelector('form') as HTMLFormElement).requestSubmit();
			await settle();
			return submitted;
		},
	};
}

function query<T extends Element>(host: HTMLElement, selector: string): T {
	const found = host.querySelector<T>(selector);
	if (!found) throw new Error(`missing ${selector}`);
	return found;
}

/** The microtask a mutation observer callback runs in, then the form's own turn. */
async function mutationsDelivered(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

const STORES: StoreKind[] = ['own', 'injected'];

describe.each(STORES)('a control renamed under a field, %s store', (kind) => {
	it('moves the registration of a native input as soon as its name changes', async () => {
		const mounted = await mountForm(
			kind,
			{ first: 'one', second: 'two' },
			<RuiField rules={{ minLength: 5 }}>
				<RuiInput name="first" required />
			</RuiField>,
		);
		const input = query<HTMLInputElement>(mounted.host, 'input');
		expect(mounted.names()).toEqual(['first']);

		input.name = 'second';
		await mutationsDelivered();

		expect(mounted.names()).toEqual(['second']);
		if (mounted.recorded) {
			expect(input.value).toBe('two');
		} else {
			expect(mounted.own()?.getValues()).toEqual({ second: 'one' });
		}
	});

	it('takes the validity of a renamed native input to the new path', async () => {
		const mounted = await mountForm(
			kind,
			{ first: '', second: '' },
			<RuiField>
				<RuiInput name="first" required />
			</RuiField>,
		);
		const input = query<HTMLInputElement>(mounted.host, 'input');
		const reported = mounted.recorded?.reports.length ?? 0;

		input.name = 'second';
		await mutationsDelivered();

		if (mounted.recorded) {
			const facts = mounted.recorded.reports.slice(reported).reduce((all, report) => ({ ...all, ...report }), {});
			expect(facts.first).toBeNull();
			expect(facts.second).toMatchObject({ type: 'valueMissing' });
		} else {
			await mounted.own()?.handleSubmit(() => {});
			expect(Object.keys(mounted.own()?.errors ?? {})).toEqual(['second']);
		}
	});

	it('keeps the rules of a renamed native input on the new path', async () => {
		const mounted = await mountForm(
			'own',
			{ first: 'ab' },
			<RuiField rules={{ minLength: { value: 5, message: 'Too short' } }}>
				<RuiInput name="first" />
			</RuiField>,
		);
		const input = query<HTMLInputElement>(mounted.host, 'input');

		input.name = 'second';
		await mutationsDelivered();
		await mounted.own()?.handleSubmit(() => {});

		expect(mounted.own()?.errors).toEqual({ second: expect.objectContaining({ message: 'Too short' }) });
	});

	it('moves the registration of a Radiant host whose name attribute changes', async () => {
		const mounted = await mountForm(
			kind,
			{ first: 3, second: 9 },
			<RuiField>
				<RuiNumberField name="first">
					<RuiNumberFieldGroup>
						<RuiNumberFieldInput />
					</RuiNumberFieldGroup>
				</RuiNumberField>
			</RuiField>,
		);
		expect(mounted.names()).toEqual(['first']);

		query<HTMLElement>(mounted.host, 'rui-number-field').setAttribute('name', 'second');
		await mutationsDelivered();

		expect(mounted.names()).toEqual(['second']);
	});

	it('moves the validity of a renamed Radiant host to the new path', async () => {
		const mounted = await mountForm(
			kind,
			{ first: 2, second: 2 },
			<RuiField>
				<RuiNumberField name="first" minValue={5}>
					<RuiNumberFieldGroup>
						<RuiNumberFieldInput />
					</RuiNumberFieldGroup>
				</RuiNumberField>
			</RuiField>,
		);
		const reported = mounted.recorded?.reports.length ?? 0;
		const host = query<HTMLElement>(mounted.host, 'rui-number-field');

		host.setAttribute('name', 'second');
		await mutationsDelivered();

		if (mounted.recorded) {
			const facts = mounted.recorded.reports.slice(reported).reduce((all, report) => ({ ...all, ...report }), {});
			expect(facts.first).toBeNull();
			expect(facts.second).toMatchObject({ type: 'rangeUnderflow' });
		} else {
			await mounted.own()?.handleSubmit(() => {});
			expect(Object.keys(mounted.own()?.errors ?? {})).toEqual(['second']);
		}
	});
});

type HostCase = { tag: string; content: () => JsxRenderable; selector: string };

const HOSTS: HostCase[] = [
	{
		tag: 'rui-checkbox',
		selector: 'rui-checkbox',
		content: () => (
			<RuiField>
				<RuiCheckbox name="first" />
			</RuiField>
		),
	},
	{
		tag: 'rui-switch',
		selector: 'rui-switch',
		content: () => (
			<RuiField>
				<RuiSwitch name="first" />
			</RuiField>
		),
	},
	{
		tag: 'rui-number-field',
		selector: 'rui-number-field',
		content: () => (
			<RuiField>
				<RuiNumberField name="first">
					<RuiNumberFieldGroup>
						<RuiNumberFieldInput />
					</RuiNumberFieldGroup>
				</RuiNumberField>
			</RuiField>
		),
	},
	{
		tag: 'rui-radio-group',
		selector: 'rui-radio-group',
		content: () => (
			<RuiField>
				<RuiRadioGroup name="first" options={[{ value: 'a', label: 'A' }]} />
			</RuiField>
		),
	},
	{
		tag: 'rui-checkbox-group',
		selector: 'rui-checkbox-group',
		content: () => (
			<RuiField>
				<RuiCheckboxGroup name="first">
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="a" />
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>
		),
	},
	{
		tag: 'rui-date-field',
		selector: 'rui-date-field',
		content: () => (
			<RuiField>
				<rui-date-field name="first" />
			</RuiField>
		),
	},
	{
		tag: 'rui-date-range-picker',
		selector: 'rui-date-range-picker',
		content: () => (
			<RuiField>
				<rui-date-range-picker name="first" />
			</RuiField>
		),
	},
];

describe.each(STORES)('a Radiant host renamed through its name property, %s store', (kind) => {
	it.each(HOSTS)(
		'moves the registration of $tag as soon as its name property is set',
		async ({ content, selector }) => {
			const mounted = await mountForm(kind, { first: undefined, second: undefined }, content());
			expect(mounted.names()).toEqual(['first']);

			query<HTMLElement & { name: string }>(mounted.host, selector).name = 'second';
			await mutationsDelivered();

			expect(mounted.names()).toEqual(['second']);
		},
	);
});

describe('the field watches only the name of its control', () => {
	function watched(control: Element): Array<MutationObserverInit | undefined> {
		return observed.filter((call) => call.target === control).map((call) => call.options);
	}

	const observed: Array<{ target: Node; options: MutationObserverInit | undefined }> = [];

	function spyOnObservers(): { disconnected: MutationObserver[] } {
		observed.length = 0;
		const disconnected: MutationObserver[] = [];
		const observe = MutationObserver.prototype.observe;
		const disconnect = MutationObserver.prototype.disconnect;
		vi.spyOn(MutationObserver.prototype, 'observe').mockImplementation(function (
			this: MutationObserver,
			target: Node,
			options?: MutationObserverInit,
		) {
			observed.push({ target, options });
			return observe.call(this, target, options);
		});
		vi.spyOn(MutationObserver.prototype, 'disconnect').mockImplementation(function (this: MutationObserver) {
			disconnected.push(this);
			return disconnect.call(this);
		});
		return { disconnected };
	}

	it('observes the name attribute of the control and nothing below or beside it', async () => {
		spyOnObservers();
		const mounted = await mountForm(
			'own',
			{ first: '' },
			<RuiField>
				<RuiInput name="first" />
			</RuiField>,
		);

		const options = watched(query<HTMLInputElement>(mounted.host, 'input'));

		expect(options.length).toBeGreaterThan(0);
		for (const option of options) {
			expect(option).toEqual({ attributes: true, attributeFilter: ['name'] });
		}
		const field = query<HTMLElement>(mounted.host, 'rui-field');
		expect(watched(field)).toEqual([]);
	});

	it('stops watching a control the field no longer resolves, and follows the new one', async () => {
		spyOnObservers();
		const mounted = await mountForm(
			'own',
			{ first: '', second: '' },
			<RuiField>
				<RuiInput name="first" />
			</RuiField>,
		);
		const field = query<HTMLElement>(mounted.host, 'rui-field');
		const old = query<HTMLInputElement>(mounted.host, 'input');
		const replacement = document.createElement('input');
		replacement.setAttribute('data-rui-control', '');
		replacement.name = 'second';

		old.replaceWith(replacement);
		field.dispatchEvent(new Event('input', { bubbles: true }));
		replacement.dispatchEvent(new Event('input', { bubbles: true }));
		await mutationsDelivered();
		expect(watched(replacement).length).toBeGreaterThan(0);

		old.name = 'first-again';
		await mutationsDelivered();

		expect(mounted.names()).toEqual(['second']);
	});

	it('disconnects its observer when the field leaves the document', async () => {
		const { disconnected } = spyOnObservers();
		const mounted = await mountForm(
			'own',
			{ first: '' },
			<RuiField>
				<RuiInput name="first" />
			</RuiField>,
		);
		const field = query<HTMLElement>(mounted.host, 'rui-field');
		const before = disconnected.length;

		field.remove();

		expect(disconnected.length).toBeGreaterThan(before);
	});
});
