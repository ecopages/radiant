import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiForm } from '../form';
import { RuiForm as RuiFormElement } from '../form/form.script';
import { RuiField, RuiFieldDescription } from '.';
import { RuiField as RuiFieldElement } from './field.script';
import { RuiInput } from '../input';
import { RuiTextarea } from '../textarea';
import { RuiSelect } from '../select';
import { RuiLabel } from '../label';
import { RuiKnob } from '../knob';
import { RuiKnob as RuiKnobElement } from '../knob/knob.script';
import { RuiSelect as RuiSelectElement } from '../select/select.script';
import { RuiCombobox } from '../combobox';
import { RuiCombobox as RuiComboboxElement } from '../combobox/combobox.script';
import { RuiDateRangePicker } from '../date-range-picker';
import { RuiDateInput as RuiDateInputElement } from '../date-input/date-input.script';
import { RuiRadioGroup, RuiRadioGroupElement } from '../radio-group';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiSwitch } from '../switch';
import { RuiSwitch as RuiSwitchElement } from '../switch/switch.script';
import { RuiSlider } from '../slider';
import { RuiSlider as RuiSliderElement } from '../slider/slider.script';
import { FormStore } from '@/lib/form/form-store';
import type { FormContextValue } from '@/lib/form/form-context';
import type { FormStateStore, FormStateStoreSnapshot } from '@/lib/form/form-state-store';

void RuiFormElement;
void RuiFieldElement;
void RuiSelectElement;
void RuiComboboxElement;
void RuiDateInputElement;
void RuiRadioGroupElement;
void RuiCheckboxGroupElement;
void RuiSliderElement;
void RuiKnobElement;
void RuiCheckboxElement;
void RuiSwitchElement;

const cleanups: Array<() => void> = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) {
		cleanup();
	}
	document.body.replaceChildren();
});

/**
 * A host store that keeps its own visit, as an engine container does, and logs every focus and blur it is told in
 * order.
 */
function createVisitStore() {
	const log: string[] = [];
	let focused: string | undefined;
	let values: Record<string, unknown> = {};
	let errors: FormStateStoreSnapshot['errors'] = {};
	let snapshot: FormStateStoreSnapshot = { values, errors, warnings: {} };
	const listeners = new Set<() => void>();
	const publish = () => {
		snapshot = { values, errors, warnings: {} };
		for (const listener of [...listeners]) listener();
	};
	const store: FormStateStore = {
		getValue: (path) => values[path],
		setValue(path, value) {
			values = { ...values, [path]: value };
			publish();
		},
		focus(path, { source }) {
			log.push(`focus ${path} ${source}`);
			focused = path;
		},
		getFocusedPath: () => focused,
		blur(path) {
			log.push(`blur ${path}`);
			if (focused === path) {
				focused = undefined;
			}
		},
		reportNative() {},
		getSnapshot: () => snapshot,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		reset() {
			focused = undefined;
		},
		async validate() {
			errors = { target: { type: 'required', message: 'Required' } };
			publish();
			return { outcome: 'invalid' };
		},
	};
	return {
		store,
		log,
		/** What a store that follows a row's rename does when the row moves to `path`. */
		follow: (path: string) => {
			focused = path;
		},
		/** What a reset or a row removal does to the visit: the store ends it and the control keeps DOM focus. */
		endVisit: () => {
			focused = undefined;
		},
	};
}

async function settle(): Promise<void> {
	await Promise.all(
		['rui-field', 'rui-select', 'rui-combobox', 'rui-date-range-picker', 'rui-date-input', 'rui-calendar'].map(
			(tag) => customElements.whenDefined(tag),
		),
	);
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

/** The catalog ships no stylesheet to this test, so the parts a pointer presses need a box to be pressed. */
function giveBoxes(): void {
	const style = document.createElement('style');
	style.textContent =
		'[data-select-trigger], [data-combobox-trigger], [role="option"] { display: block; min-width: 40px; min-height: 20px; }';
	document.head.append(style);
	cleanups.push(() => style.remove());
}

/** Mounts `target` between two plain text fields, in a form that drives `store`, or its own store with none. */
async function mountVisit(target: JsxRenderable, store?: FormStateStore) {
	giveBoxes();
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(
		<RuiForm ref={(form) => (form && store ? form.connect(store) : undefined)}>
			<RuiField>
				<RuiInput name="before" aria-label="Before" />
			</RuiField>
			{target}
			<RuiField>
				<RuiInput name="after" aria-label="After" />
			</RuiField>
		</RuiForm>,
	);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await settle();
	const form = host.querySelector('rui-form') as RuiFormElement;
	const input = (name: string) => host.querySelector(`input[name="${name}"]`) as HTMLInputElement;
	return { host, form, before: input('before'), after: input('after') };
}

type Mounted = Awaited<ReturnType<typeof mountVisit>>;
type Step = (mounted: Mounted) => Promise<void>;

const press =
	(key: string): Step =>
	async () => {
		await userEvent.keyboard(key.length > 1 ? `{${key}}` : key);
		await settle();
	};
const click =
	(selector: string): Step =>
	async () => {
		await userEvent.click(document.querySelector(selector) as HTMLElement);
		await settle();
	};
/** Tabs until `selector` holds focus, so a case does not depend on how many tab stops a control has. */
const tabTo =
	(selector: string): Step =>
	async ({ host }) => {
		const wanted = host.querySelector(selector);
		for (let tabs = 0; tabs < 12 && document.activeElement !== wanted; tabs += 1) {
			await userEvent.tab();
		}
		await settle();
	};

type VisitCase = {
	name: string;
	view: JsxRenderable;
	/** What a pointer press enters the field by; it also opens a popup. */
	press: string;
	keyboard: Step[];
	pointer: Step[];
};

const options = [
	{ value: 'cat', label: 'Cat' },
	{ value: 'dog', label: 'Dog' },
];

const CASES: VisitCase[] = [
	{
		name: 'input',
		view: (
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>
		),
		press: 'input[name="target"]',
		keyboard: [press('a')],
		pointer: [press('a')],
	},
	{
		name: 'textarea',
		view: (
			<RuiField>
				<RuiTextarea name="target" aria-label="Target" />
			</RuiField>
		),
		press: 'textarea[name="target"]',
		keyboard: [press('a')],
		pointer: [press('a')],
	},
	...[false, true].map((portal): VisitCase => ({
		name: `select with portal ${portal}`,
		view: (
			<RuiField>
				<RuiSelect name="target" label="Target" options={options} portal={portal} />
			</RuiField>
		),
		press: '[data-select-trigger]',
		keyboard: [press('Enter'), press('ArrowDown'), press('Enter')],
		pointer: [click('[role="option"][data-value="dog"]')],
	})),
	...[false, true].map((portal): VisitCase => ({
		name: `combobox with portal ${portal}`,
		view: (
			<RuiField>
				<RuiCombobox name="target" label="Target" options={options} portal={portal} />
			</RuiField>
		),
		press: '[data-combobox-input]',
		keyboard: [press('ArrowDown'), press('ArrowDown'), press('Enter')],
		pointer: [click('[data-combobox-trigger]'), click('[role="option"][data-value="dog"]')],
	})),
	...[false, true].map((portal): VisitCase => ({
		name: `date-range-picker with portal ${portal}`,
		view: (
			<RuiField>
				<RuiDateRangePicker name="target" value="2026-08-01/2026-08-14" locale="en-US" portal={portal} />
			</RuiField>
		),
		press: '[data-range-trigger]',
		keyboard: [tabTo('[data-range-trigger]'), press('Enter'), press('Escape')],
		pointer: [click('[data-range-trigger]'), press('Escape')],
	})),
	{
		name: 'radio group',
		view: (
			<RuiField>
				<RuiRadioGroup name="target" label="Target" options={options} value="cat" />
			</RuiField>
		),
		press: 'input[value="cat"]',
		keyboard: [press('ArrowDown'), press('ArrowUp')],
		pointer: [click('input[value="dog"]'), click('input[value="cat"]')],
	},
	{
		name: 'checkbox group',
		view: (
			<RuiField>
				<RuiCheckboxGroup
					name="target"
					label="Target"
					options={[
						{ value: 'a', label: 'Alpha' },
						{ value: 'b', label: 'Beta' },
						{ value: 'c', label: 'Gamma' },
					]}
				/>
			</RuiField>
		),
		press: 'input[value="a"]',
		keyboard: [press('Tab'), press(' '), press('Tab')],
		pointer: [click('input[value="b"]'), click('input[value="c"]')],
	},
	{
		name: 'slider',
		view: (
			<RuiField>
				<RuiSlider name="target" label="Target" value={5} min={0} max={10} />
			</RuiField>
		),
		press: '[data-thumb]',
		keyboard: [press('ArrowRight')],
		pointer: [press('ArrowRight')],
	},
];

describe.each(CASES)('rui-field visit of a $name', (visitCase) => {
	it.each(['keyboard', 'pointer'] as const)('is one focus and one blur by %s', async (device) => {
		const { store, log } = createVisitStore();
		const mounted = await mountVisit(visitCase.view, store);
		const { host, before, after } = mounted;
		before.focus();
		await settle();
		log.length = 0;

		if (device === 'keyboard') {
			await userEvent.tab();
		} else {
			await userEvent.click(host.querySelector(visitCase.press) as HTMLElement);
		}
		await settle();
		expect(log, 'entering').toEqual(['blur before', 'focus target user']);

		for (const step of visitCase[device]) {
			await step(mounted);
		}
		expect(log, 'inside').toEqual(['blur before', 'focus target user']);

		if (device === 'keyboard') {
			for (let tabs = 0; tabs < 12 && document.activeElement !== after; tabs += 1) {
				await userEvent.tab();
			}
		} else {
			await userEvent.click(after);
		}
		await settle();
		expect(document.activeElement).toBe(after);
		expect(log, 'leaving, the blur of the field before the focus of the next').toEqual([
			'blur before',
			'focus target user',
			'blur target',
			'focus after user',
		]);
	});
});

describe('rui-field visit when the user presses part of the field that cannot take focus', () => {
	const checkboxOptions = [
		{ value: 'a', label: 'Alpha' },
		{ value: 'b', label: 'Beta' },
	];

	const PRESSES = [
		{
			name: 'checkbox',
			view: (
				<RuiField>
					<RuiCheckbox name="target">Agree</RuiCheckbox>
				</RuiField>
			),
			press: '.rui-checkbox__label',
		},
		{
			name: 'switch',
			view: (
				<RuiField>
					<RuiSwitch name="target">Notify</RuiSwitch>
				</RuiField>
			),
			press: '.rui-switch__label',
		},
		{
			name: 'select',
			view: (
				<RuiField>
					<RuiLabel>Target</RuiLabel>
					<RuiSelect name="target" options={options} />
				</RuiField>
			),
			press: '[data-rui-field-label]',
		},
		{
			name: 'knob',
			view: (
				<RuiField>
					<RuiLabel>Target</RuiLabel>
					<RuiKnob name="target" value={20} min={0} max={100} />
				</RuiField>
			),
			press: '[data-rui-field-label]',
		},
		{
			name: 'slider',
			view: (
				<RuiField>
					<RuiLabel>Target</RuiLabel>
					<RuiSlider name="target" value={20} min={0} max={100} />
				</RuiField>
			),
			press: '[data-rui-field-label]',
		},
		{
			name: 'radio group',
			view: (
				<RuiField>
					<RuiRadioGroup name="target" label="Target" options={options} value="cat" />
				</RuiField>
			),
			press: '.rui-radio:last-child .rui-radio__label',
		},
		{
			name: 'checkbox group',
			view: (
				<RuiField>
					<RuiCheckboxGroup name="target" label="Target" options={checkboxOptions} />
				</RuiField>
			),
			press: '.rui-checkbox:last-child .rui-checkbox__label',
		},
	];

	it.each(PRESSES)('stays one visit when the label of a $name is pressed', async ({ view, press: selector }) => {
		const { store, log } = createVisitStore();
		const { host, before, after } = await mountVisit(view, store);
		before.focus();
		await userEvent.tab();
		await settle();
		expect(log).toEqual(['focus before user', 'blur before', 'focus target user']);

		await userEvent.click(host.querySelector(selector) as HTMLElement);
		await settle();
		expect(log).toEqual(['focus before user', 'blur before', 'focus target user']);

		await userEvent.click(after);
		await settle();
		expect(log).toEqual([
			'focus before user',
			'blur before',
			'focus target user',
			'blur target',
			'focus after user',
		]);
	});

	it('ends the visit once, when the press ends, for text of the field that no control takes focus back for', async () => {
		const { store, log } = createVisitStore();
		const { host, before } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
				<RuiFieldDescription>About the target</RuiFieldDescription>
			</RuiField>,
			store,
		);
		before.focus();
		await userEvent.tab();
		await settle();

		await userEvent.click(host.querySelector('p') as HTMLElement);
		await settle();

		expect(log).toEqual(['focus before user', 'blur before', 'focus target user', 'blur target']);
	});
});

describe('rui-field visit with Shift+Tab', () => {
	it('is one visit across the options of a checkbox group', async () => {
		const { store, log } = createVisitStore();
		const { before, after } = await mountVisit(
			<RuiField>
				<RuiCheckboxGroup
					name="target"
					label="Target"
					options={[
						{ value: 'a', label: 'Alpha' },
						{ value: 'b', label: 'Beta' },
					]}
				/>
			</RuiField>,
			store,
		);
		after.focus();
		log.length = 0;

		await userEvent.tab({ shift: true });
		await userEvent.tab({ shift: true });
		await userEvent.tab({ shift: true });

		expect(document.activeElement).toBe(before);
		expect(log).toEqual(['blur after', 'focus target user', 'blur target', 'focus before user']);
	});
});

describe('rui-field visit into a popup the field owns', () => {
	const view = (
		<RuiField>
			<RuiDateRangePicker name="target" value="2026-08-01/2026-08-14" locale="en-US" portal />
		</RuiField>
	);

	async function openPopup() {
		const { store, log } = createVisitStore();
		const mounted = await mountVisit(view, store);
		const toggle = mounted.host.querySelector('[data-range-trigger]') as HTMLButtonElement;
		const popup = mounted.host.ownerDocument.querySelector('[data-range-popover]') as HTMLElement;
		await userEvent.click(toggle);
		await settle();
		expect(popup.parentElement).toBe(document.body);
		log.length = 0;
		return { ...mounted, store, log, toggle, popup };
	}

	it('counts a move into the portaled popup and back as one visit', async () => {
		const { log, toggle, popup } = await openPopup();
		const day = popup.querySelector('[data-calendar-day]') as HTMLElement;

		expect(log).toEqual([]);
		day.focus();
		toggle.focus();
		day.focus();
		toggle.focus();

		expect(log).toEqual([]);
	});

	it('ends the visit when focus leaves from inside the popup', async () => {
		const { log, popup, after } = await openPopup();
		const day = popup.querySelector('[data-calendar-day]') as HTMLElement;

		day.focus();
		after.focus();

		expect(log).toEqual(['blur target', 'focus after user']);
	});
});

describe('rui-field focus source', () => {
	it('reports the focus rui-form moves after a failed submit as program, and the next one as user', async () => {
		const { store, log } = createVisitStore();
		const { form, host, after } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
			store,
		);
		form.addEventListener('rui-invalid', (event) => {
			form.focusField(Object.keys((event as CustomEvent<{ errors: object }>).detail.errors));
		});
		log.length = 0;

		(form.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();
		expect(log).toEqual(['focus target program']);

		after.focus();
		(host.querySelector('input[name="target"]') as HTMLInputElement).focus();
		expect(log).toEqual([
			'focus target program',
			'blur target',
			'focus after user',
			'blur after',
			'focus target user',
		]);
	});

	it('reports a focus the form moves with focusField as program', async () => {
		const { store, log } = createVisitStore();
		const { form } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
			store,
		);

		form.focusField(['target']);

		expect(log).toEqual(['focus target program']);
	});
});

describe('rui-field visit focus source when an ancestor stops focusin', () => {
	it('reports a focus the form moves with focusField as program, though the enter is judged in the next task', async () => {
		const { store, log } = createVisitStore();
		const { host, form } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
			store,
		);
		const field = host.querySelector('input[name="target"]')!.closest('rui-field') as HTMLElement;
		field.parentElement!.addEventListener('focusin', (event) => event.stopPropagation());

		form.focusField(['target']);
		await settle();

		expect(log).toEqual(['focus target program']);
	});
});

describe('rui-field visit the store ended', () => {
	it('reports no blur for a visit a reset or a row removal ended, and the next visit is reported', async () => {
		const { store, log, endVisit } = createVisitStore();
		const { host, after } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
			store,
		);
		const target = host.querySelector('input[name="target"]') as HTMLInputElement;
		target.focus();
		log.length = 0;

		endVisit();
		after.focus();
		expect(log).toEqual(['focus after user']);

		target.focus();
		after.focus();
		expect(log).toEqual(['focus after user', 'blur after', 'focus target user', 'blur target', 'focus after user']);
	});
});

describe('rui-field visit already open when the form takes over', () => {
	it('opens the visit of a field that holds focus when rui-form connects', async () => {
		const tag = `rui-form-late-${Math.random().toString(36).slice(2, 8)}`;
		const host = document.createElement('div');
		host.innerHTML = `<${tag}><form data-ref="form"><rui-field><input name="target" data-rui-control aria-label="Target"></rui-field></form></${tag}>`;
		document.body.append(host);
		cleanups.push(() => host.remove());
		const input = host.querySelector('input') as HTMLInputElement;
		input.focus();
		await settle();
		const { store, log } = createVisitStore();

		customElements.define(tag, class extends RuiFormElement {});
		(host.querySelector(tag) as RuiFormElement).connect(store);
		await settle();

		expect(log).toEqual(['focus target user']);
		document.body.focus();
		input.blur();
		expect(log).toEqual(['focus target user', 'blur target']);
	});

	it('opens the visit of a field that holds focus when it gets its name', async () => {
		const { store, log } = createVisitStore();
		const { host } = await mountVisit(
			<RuiField>
				<RuiInput aria-label="Target" />
			</RuiField>,
			store,
		);
		const input = host.querySelectorAll('input')[1] as HTMLInputElement;
		input.focus();
		log.length = 0;

		input.name = 'target';
		await settle();

		expect(log).toEqual(['focus target user']);
	});

	it('tells a store that takes the form over about the visit in progress', async () => {
		const { host, form } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
		);
		(host.querySelector('input[name="target"]') as HTMLInputElement).focus();
		const { store, log } = createVisitStore();

		form.connect(store);
		await settle();

		expect(log).toEqual(['focus target user']);
	});
});

describe('rui-field visit when the field goes away or is renamed', () => {
	const view = (
		<RuiField>
			<RuiInput name="target" aria-label="Target" />
		</RuiField>
	);

	/** A browser may report no `focusout` for a focused element that is removed, so none reaches the document here. */
	function silenceFocusOut(): void {
		const stop = (event: Event) => event.stopPropagation();
		window.addEventListener('focusout', stop, true);
		cleanups.push(() => window.removeEventListener('focusout', stop, true));
	}

	it('tells the form the user left a field that is removed mid-visit, once', async () => {
		const { store, log } = createVisitStore();
		const { host } = await mountVisit(view, store);
		(host.querySelector('input[name="target"]') as HTMLInputElement).focus();
		log.length = 0;

		silenceFocusOut();
		host.querySelectorAll('rui-field')[1]!.remove();
		await settle();

		expect(log).toEqual(['blur target']);
		expect(store.getFocusedPath()).toBeUndefined();
	});

	it('tells the form nothing for a field removed after the store ended the visit', async () => {
		const { store, log, endVisit } = createVisitStore();
		const { host } = await mountVisit(view, store);
		(host.querySelector('input[name="target"]') as HTMLInputElement).focus();
		log.length = 0;

		endVisit();
		silenceFocusOut();
		host.querySelectorAll('rui-field')[1]!.remove();
		await settle();

		expect(log).toEqual([]);
	});

	it('blurs under the key a store that follows a rename holds the visit under', async () => {
		const { store, log, follow } = createVisitStore();
		const { host, after } = await mountVisit(view, store);
		const input = host.querySelector('input[name="target"]') as HTMLInputElement;
		input.focus();
		log.length = 0;

		input.name = 'renamed';
		follow('renamed');
		await settle();
		after.focus();

		expect(log).toEqual(['blur renamed', 'focus after user']);
	});
});

describe('rui-field visit when a focused control loses its name and gets another', () => {
	it('opens a visit for the new name while the control keeps focus, and blurs it once', async () => {
		const { store, log } = createVisitStore();
		const { host, after } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
			store,
		);
		const input = host.querySelector('input[name="target"]') as HTMLInputElement;
		input.focus();
		log.length = 0;

		input.removeAttribute('name');
		await settle();
		input.setAttribute('name', 'renamed');
		await settle();
		expect(log).toContain('focus renamed user');

		after.focus();
		await settle();

		expect(log.filter((entry) => entry.startsWith('blur renamed'))).toEqual(['blur renamed']);
		expect(store.getFocusedPath()).toBe('after');
	});

	it('marks the new name touched on the built-in store when the user leaves it', async () => {
		const { host, form, after } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
		);
		const store = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext().store as FormStore;
		const input = host.querySelector('input[name="target"]') as HTMLInputElement;
		input.focus();

		input.removeAttribute('name');
		await settle();
		input.setAttribute('name', 'renamed');
		await settle();
		expect(store.getFocusedPath()).toBe('renamed');

		after.focus();
		await settle();

		expect(store.touched).toMatchObject({ renamed: true });
	});
});

describe('the built-in store focus and blur', () => {
	it('keeps the path the user is in until they leave it', async () => {
		const { host, form, after } = await mountVisit(
			<RuiField>
				<RuiInput name="target" aria-label="Target" />
			</RuiField>,
		);
		const context = (
			form as unknown as { formProvider: { getContext(): FormContextValue } }
		).formProvider.getContext();
		const store = context.store as FormStore;
		expect(store.getFocusedPath()).toBeUndefined();

		(host.querySelector('input[name="target"]') as HTMLInputElement).focus();
		expect(store.getFocusedPath()).toBe('target');

		after.focus();
		expect(store.getFocusedPath()).toBe('after');
	});

	it('forgets the path on reset', () => {
		const store = new FormStore();
		store.focus('a', { source: 'user' });
		expect(store.getFocusedPath()).toBe('a');

		store.reset();

		expect(store.getFocusedPath()).toBeUndefined();
	});

	it('ignores a blur of another path', async () => {
		const store = new FormStore();
		store.focus('a', { source: 'program' });

		await store.handleFieldBlur('b');
		expect(store.getFocusedPath()).toBe('a');

		await store.handleFieldBlur('a');
		expect(store.getFocusedPath()).toBeUndefined();
	});
});
