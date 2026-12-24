import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RadiantElement, customElement, prop } from '@ecopages/radiant';
import { RuiForm } from './form';
import { RuiForm as RuiFormElement } from './form.script';
import { RuiField } from '../field';
import { RuiField as RuiFieldElement } from '../field/field.script';
import { RuiInput } from '../input';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { announceControlConnect, registerFieldControl } from '@/lib/form/control-protocol';
import { FormStore } from '@/lib/form/form-store';
import type { FormContextValue } from '@/lib/form/form-context';

void RuiFormElement;
void RuiFieldElement;
void RuiCheckboxElement;

/** A control host as an application writes one: its `name` is a property, which JSX assigns at the end of a render. */
@customElement('x-window-host')
class WindowHost extends RadiantElement {
	@prop({ type: String, defaultValue: '' }) name: string;
	@prop({ type: String, defaultValue: '' }) value: string;

	protected override onConnected(): void {
		announceControlConnect(this);
	}
}

registerFieldControl('x-window-host', {
	read: (host) => Reflect.get(host, 'value'),
	write: (host, value) => void Reflect.set(host, 'value', value ?? ''),
});

const cleanup: Array<() => void> = [];
let warn: MockInstance<typeof console.warn>;

const unnamedWarnings = () => warn.mock.calls.map(([text]) => String(text)).filter((text) => text.includes('no name'));

async function settle(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	await new Promise((resolve) => setTimeout(resolve, 0));
}

function mount() {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup.push(() => {
		root.unmount();
		host.remove();
	});
	return {
		host,
		show: (fields: JsxRenderable) => root.render(<RuiForm>{fields}</RuiForm>),
		store: () => {
			const form = host.querySelector('rui-form') as unknown as {
				formProvider: { getContext(): FormContextValue };
			};
			return form.formProvider.getContext().store as FormStore;
		},
		control: (name: string) =>
			[...host.querySelectorAll<HTMLElement>('x-window-host, rui-checkbox, input')].find(
				(element) => Reflect.get(element, 'name') === name,
			),
	};
}

const hostField = (name: string, key: string = name) => (
	<RuiField key={key}>
		<WindowHost name={name} />
	</RuiField>
);

const inputField = (name: string, key: string = name) => (
	<RuiField key={key}>
		<RuiInput name={name} />
	</RuiField>
);

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
	for (const dispose of cleanup.splice(0)) dispose();
	vi.restoreAllMocks();
});

describe('a field rendered in the pass that removes another', () => {
	it('does not call a control unnamed before the render has set its name', async () => {
		const { show, store } = mount();
		show([inputField('first'), hostField('a', 'a_1'), hostField('b', 'b_2')]);
		await settle();
		expect(unnamedWarnings()).toEqual([]);
		store().setValue('a', 'kept a');
		store().setValue('b', 'kept b');

		show([inputField('first'), hostField('b', 'b_1'), hostField('a', 'a_2')]);
		await settle();

		expect(store().getRegisteredFieldNames().sort()).toEqual(['a', 'b', 'first']);
		expect(store().getValue('a')).toBe('kept a');
		expect(store().getValue('b')).toBe('kept b');
		expect(unnamedWarnings()).toEqual([]);
	});

	it('does not call a catalog control unnamed either', async () => {
		const { show, store } = mount();
		const checkbox = (name: string, key: string) => (
			<RuiField key={key}>
				<RuiCheckbox name={name} />
			</RuiField>
		);
		show([inputField('first'), checkbox('a', 'a_1'), checkbox('b', 'b_2')]);
		await settle();

		show([inputField('first'), checkbox('b', 'b_1'), checkbox('a', 'a_2')]);
		await settle();

		expect(store().getRegisteredFieldNames().sort()).toEqual(['a', 'b', 'first']);
		expect(unnamedWarnings()).toEqual([]);
	});

	it('still warns once about a control that has no name', async () => {
		const { show, store } = mount();
		show([inputField('first'), hostField('old')]);
		await settle();

		show([inputField('first'), hostField('')]);
		await settle();

		expect(store().getRegisteredFieldNames()).toEqual(['first']);
		expect(unnamedWarnings()).toHaveLength(1);
	});

	it.each([
		['alone', false],
		['while another field leaves', true],
	])('validates a new field when the form submits right after the render, added %s', async (_label, leaves) => {
		const { host, show } = mount();
		const outcomes: string[] = [];
		host.addEventListener('rui-submit', () => outcomes.push('submitted'));
		host.addEventListener('rui-invalid', () => outcomes.push('invalid'));
		show([inputField('first'), hostField('other')]);
		await settle();

		show([
			inputField('first'),
			<RuiField key="added" rules={{ required: 'Required' }}>
				<WindowHost name="added" />
			</RuiField>,
			...(leaves ? [] : [hostField('other')]),
		]);
		(host.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();

		expect(outcomes).toEqual(['invalid']);
	});
});

describe('a control replaced inside a field that stays', () => {
	it('keeps the registration while another field leaves in the same render', async () => {
		const { show, store } = mount();
		const swapped = (control: JsxRenderable) => <RuiField key="stays">{control}</RuiField>;
		show([swapped(<RuiInput name="stays" />), hostField('leaves')]);
		await settle();
		store().setValue('stays', 'kept');

		show([swapped(<WindowHost name="stays" />)]);
		const duringWindow = store().getRegisteredFieldNames();
		await settle();

		expect(store().getRegisteredFieldNames()).toEqual(['stays']);
		expect(store().getValue('stays')).toBe('kept');
		expect(duringWindow).toEqual(['stays']);
		expect(unnamedWarnings()).toEqual([]);
	});

	it('does not call a control unnamed that joins a field already in the form', async () => {
		const { show, store } = mount();
		const joined = (control: JsxRenderable) => <RuiField key="stays">{control}</RuiField>;
		show([joined(null), hostField('leaves')]);
		await settle();

		show([joined(<WindowHost name="joined" />)]);
		await settle();

		expect(store().getRegisteredFieldNames()).toEqual(['joined']);
		expect(unnamedWarnings()).toEqual([]);
	});

	it.each([
		['alone', false],
		['while another field leaves', true],
	])('validates the field when the form submits right after the render, replaced %s', async (_label, leaves) => {
		const { host, show } = mount();
		const required = (control: JsxRenderable) => (
			<RuiField key="stays" rules={{ required: 'Required' }}>
				{control}
			</RuiField>
		);
		const outcomes: string[] = [];
		host.addEventListener('rui-submit', () => outcomes.push('submitted'));
		host.addEventListener('rui-invalid', () => outcomes.push('invalid'));
		show([required(<RuiInput name="stays" />), hostField('other')]);
		await settle();

		show([required(<WindowHost name="stays" />), ...(leaves ? [] : [hostField('other')])]);
		(host.querySelector('form') as HTMLFormElement).requestSubmit();
		await settle();

		expect(outcomes).toEqual(['invalid']);
	});

	it('keeps the registration when the replaced control held focus', async () => {
		const { show, store, control } = mount();
		const swapped = (child: JsxRenderable) => <RuiField key="stays">{child}</RuiField>;
		show([swapped(<RuiInput name="stays" />)]);
		await settle();
		control('stays')?.focus();
		await settle();

		show([swapped(<WindowHost name="stays" />)]);
		await settle();

		expect(store().getRegisteredFieldNames()).toEqual(['stays']);
		expect(unnamedWarnings()).toEqual([]);
	});
});
