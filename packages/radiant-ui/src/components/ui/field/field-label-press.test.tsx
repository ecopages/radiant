import { afterEach, describe, expect, it } from 'vitest';
import { within } from 'storybook/test';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, state } from '@ecopages/radiant';
import { contextSelector } from '@ecopages/radiant/context';
import { registerFieldControl } from '@/lib/form/control-protocol';
import { fieldAriaBindings } from './field-aria';
import { fieldContext, type FieldContextValue } from './field-context';
import { RuiField } from './field';
import { RuiField as RuiFieldElement } from './field.script';
import { RuiLabel } from '../label';
import { focusTargetOnLabelPress } from '../shared/field-label';
import { RuiSelect } from '../select';
import { RuiSelect as RuiSelectElement } from '../select/select.script';
import { RuiKnob } from '../knob';
import { RuiKnob as RuiKnobElement } from '../knob/knob.script';
import { RuiSlider } from '../slider';
import { RuiSlider as RuiSliderElement } from '../slider/slider.script';
import { RuiCombobox } from '../combobox';
import { RuiCombobox as RuiComboboxElement } from '../combobox/combobox.script';
import { RuiNumberField } from '../number-field';
import { RuiNumberField as RuiNumberFieldElement } from '../number-field/number-field.script';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiSwitch } from '../switch';
import { RuiSwitch as RuiSwitchElement } from '../switch/switch.script';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiRadioGroup, RuiRadioGroupElement } from '../radio-group';
import { RuiTagGroup } from '../tag-group';
import { RuiTagGroup as RuiTagGroupElement } from '../tag-group/tag-group.script';
import { RuiDateInput } from '../date-input';
import { RuiDateInput as RuiDateInputElement } from '../date-input/date-input.script';

void RuiFieldElement;
void RuiSelectElement;
void RuiKnobElement;
void RuiSliderElement;
void RuiComboboxElement;
void RuiNumberFieldElement;
void RuiCheckboxElement;
void RuiSwitchElement;
void RuiCheckboxGroupElement;
void RuiRadioGroupElement;
void RuiTagGroupElement;
void RuiDateInputElement;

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
			'rui-select',
			'rui-knob',
			'rui-slider',
			'rui-combobox',
			'rui-number-field',
			'rui-checkbox-group',
			'rui-radio-group',
			'rui-tag-group',
			'rui-date-input',
		].map((tag) => customElements.whenDefined(tag)),
	);
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

async function mount(view: JsxRenderable): Promise<HTMLElement> {
	const style = document.createElement('style');
	style.textContent =
		'[data-select-trigger], [data-combobox-trigger], [data-knob-control], [data-thumb] { display: block; min-width: 40px; min-height: 20px; }';
	document.head.append(style);
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(view);
	cleanups.push(() => {
		root.unmount();
		host.remove();
		style.remove();
	});
	await settled();
	return host;
}

/** Controls whose ARIA target is one focusable, non-labelable or script-named part: a label press must focus it. */
const SINGLE_CONTROLS: Array<{
	name: string;
	view: (disabled?: boolean) => JsxRenderable;
	role: string;
	target: string;
}> = [
	{
		name: 'select',
		view: (disabled) => (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiSelect name="target" options={OPTIONS} disabled={disabled} />
			</RuiField>
		),
		role: 'combobox',
		target: '[data-select-trigger]',
	},
	{
		name: 'knob',
		view: (disabled) => (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiKnob name="target" value={20} min={0} max={100} disabled={disabled} />
			</RuiField>
		),
		role: 'slider',
		target: '[data-knob-control]',
	},
	{
		name: 'slider',
		view: (disabled) => (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiSlider name="target" value={20} min={0} max={100} disabled={disabled} />
			</RuiField>
		),
		role: 'slider',
		target: '[data-thumb]:not([hidden])',
	},
	{
		name: 'combobox',
		view: (disabled) => (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiCombobox name="target" options={OPTIONS} disabled={disabled} />
			</RuiField>
		),
		role: 'combobox',
		target: '[data-combobox-input]',
	},
	{
		name: 'number field',
		view: (disabled) => (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiNumberField name="target" value={3} disabled={disabled} />
			</RuiField>
		),
		role: 'spinbutton',
		target: '[data-number-field-input]',
	},
];

describe('a label press on a single control of a field', () => {
	it.each(SINGLE_CONTROLS)('focuses the $name and names it with the label', async ({ view, role, target }) => {
		const host = await mount(view());
		const control = host.querySelector<HTMLElement>(target) as HTMLElement;

		await userEvent.click(host.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(control);
		expect(within(host).getByRole(role, { name: 'Target' })).toBe(control);
	});

	it.each(SINGLE_CONTROLS)('keeps focus on the $name when the press starts inside it', async ({ view, target }) => {
		const host = await mount(view());
		const control = host.querySelector<HTMLElement>(target) as HTMLElement;
		control.focus();

		await userEvent.click(host.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(control);
	});

	it.each(SINGLE_CONTROLS)('focuses nothing when the $name is disabled', async ({ view, target }) => {
		const host = await mount(view(true));
		const control = host.querySelector<HTMLElement>(target) as HTMLElement;

		(host.querySelector('label') as HTMLElement).click();

		expect(document.activeElement).not.toBe(control);
		expect(host.contains(document.activeElement)).toBe(false);
	});
});

describe('a label press on a single native control of a field', () => {
	it('leaves a checkbox and a switch to the browser', async () => {
		const host = await mount(
			<div>
				<RuiField>
					<RuiLabel>Agree</RuiLabel>
					<RuiCheckbox name="agree" />
				</RuiField>
				<RuiField>
					<RuiLabel>Notify</RuiLabel>
					<RuiSwitch name="notify" />
				</RuiField>
			</div>,
		);
		const [agree, notify] = Array.from(host.querySelectorAll<HTMLElement>('input'));

		await userEvent.click(host.querySelectorAll('label[data-rui-field-label]')[0] as HTMLElement);
		expect(document.activeElement).toBe(agree);
		await userEvent.click(host.querySelectorAll('label[data-rui-field-label]')[1] as HTMLElement);
		expect(document.activeElement).toBe(notify);
	});
});

/** Controls whose ARIA target names a set of controls, as a `<legend>` does: a label press focuses nothing. */
const GROUPS: Array<{ name: string; view: JsxRenderable; role: string; target: string }> = [
	{
		name: 'checkbox group',
		view: (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiCheckboxGroup name="target" options={OPTIONS} />
			</RuiField>
		),
		role: 'group',
		target: '[data-checkbox-group-root]',
	},
	{
		name: 'radio group',
		view: (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiRadioGroup name="target" options={OPTIONS} />
			</RuiField>
		),
		role: 'radiogroup',
		target: '[data-radio-group-root]',
	},
	{
		name: 'tag group',
		view: (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiTagGroup name="target" tags={OPTIONS} />
			</RuiField>
		),
		role: 'list',
		target: '[data-tag-list]',
	},
	{
		name: 'date input',
		view: (
			<RuiField>
				<RuiLabel>Target</RuiLabel>
				<RuiDateInput name="target" value="2026-08-01" locale="en-US" />
			</RuiField>
		),
		role: 'group',
		target: '[data-ref="root"]',
	},
];

describe('a label press on a group of controls of a field', () => {
	it.each(GROUPS)('focuses nothing in the $name and names it with the label', async ({ view, role, target }) => {
		const host = await mount(view);
		const group = host.querySelector<HTMLElement>(target) as HTMLElement;

		await userEvent.click(host.querySelector('label') as HTMLElement);

		expect(host.contains(document.activeElement) && document.activeElement !== document.body).toBe(false);
		expect(within(host).getByRole(role, { name: 'Target' })).toBe(group);
	});

	it.each(GROUPS)('focuses nothing in the $name when its root is a tab stop', async ({ view, target }) => {
		const host = await mount(view);
		const group = host.querySelector<HTMLElement>(target) as HTMLElement;
		group.tabIndex = 0;

		await userEvent.click(host.querySelector('label') as HTMLElement);

		expect(document.activeElement).not.toBe(group);
	});
});

/**
 * Third-party hosts that paint their own ARIA target: one is a single focusable `div`, the other a `fieldset` of
 * slots whose root is a tab stop.
 */
@customElement('x-press-single')
class PressSingle extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@bindTo(fieldAriaBindings('[data-ref="target"]'))
	@state
	field?: FieldContextValue = undefined;
}

@customElement('x-press-group')
class PressGroup extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@bindTo(fieldAriaBindings('[data-ref="target"]'))
	@state
	field?: FieldContextValue = undefined;
}

void PressSingle;
void PressGroup;

for (const tag of ['x-press-single', 'x-press-group']) {
	registerFieldControl(tag, { read: () => '', write: () => {} });
}

async function mountHost(markup: string): Promise<HTMLElement> {
	const field = document.createElement('rui-field');
	field.setAttribute('name', 'code');
	field.innerHTML = `<label data-rui-field-label>Code</label>${markup}`;
	document.body.append(field);
	cleanups.push(() => field.remove());
	await settled();
	return field;
}

describe('a label press on the ARIA target a host paints', () => {
	it('focuses a single focusable target and names it with the label', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]"><div data-ref="target" role="textbox" tabindex="0"></div></x-press-single>',
		);
		const target = field.querySelector('[data-ref="target"]') as HTMLElement;

		await userEvent.click(field.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(target);
		expect(within(field).getByRole('textbox', { name: 'Code' })).toBe(target);
		expect(field.querySelector('label')!.hasAttribute('for')).toBe(false);
	});

	it('focuses nothing for a group of slots, whose root is a tab stop, and names it with the label', async () => {
		const field = await mountHost(
			'<x-press-group data-rui-aria-target="[data-ref=target]"><fieldset data-ref="target" tabindex="0"><input aria-label="Character 1 of 2" /><input aria-label="Character 2 of 2" /></fieldset></x-press-group>',
		);
		const group = field.querySelector('[data-ref="target"]') as HTMLElement;

		await userEvent.click(field.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(document.body);
		expect(within(field).getByRole('group', { name: 'Code' })).toBe(group);
		expect(field.querySelector('label')!.hasAttribute('for')).toBe(false);
	});

	it('names a native input target with the label and focuses it on a press', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]"><input data-ref="target" type="text" /></x-press-single>',
		);
		const input = field.querySelector('input') as HTMLInputElement;
		const label = field.querySelector('label') as HTMLLabelElement;

		await userEvent.click(label);

		expect(document.activeElement).toBe(input);
		expect(within(field).getByRole('textbox', { name: 'Code' })).toBe(input);
	});

	it('focuses nothing when the target is aria-disabled', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]"><div data-ref="target" role="textbox" tabindex="0" aria-disabled="true"></div></x-press-single>',
		);

		await userEvent.click(field.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(document.body);
	});

	it('focuses nothing when an ancestor of the target is aria-disabled', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]" aria-disabled="true"><div data-ref="target" role="textbox" tabindex="0"></div></x-press-single>',
		);

		await userEvent.click(field.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(document.body);
	});

	it('focuses a target that declares aria-disabled="false" inside an aria-disabled ancestor', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]" aria-disabled="true"><div data-ref="target" role="textbox" tabindex="0" aria-disabled="false"></div></x-press-single>',
		);
		const target = field.querySelector('[data-ref="target"]') as HTMLElement;

		await userEvent.click(field.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(target);
	});

	it('focuses nothing when the field sits in the shadow root of an aria-disabled host', async () => {
		const outer = document.createElement('div');
		outer.setAttribute('role', 'group');
		outer.setAttribute('aria-disabled', 'true');
		document.body.append(outer);
		cleanups.push(() => outer.remove());
		const shadow = outer.attachShadow({ mode: 'open' });
		const label = document.createElement('label');
		label.htmlFor = 'shadow-target';
		label.textContent = 'Code';
		const target = document.createElement('div');
		target.id = 'shadow-target';
		target.setAttribute('role', 'textbox');
		target.tabIndex = 0;
		shadow.append(label, target);
		focusTargetOnLabelPress(label);

		label.click();

		expect(shadow.activeElement).not.toBe(target);
	});

	it('leaves a press on a video with controls inside the label to the video', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]"><div data-ref="target" role="textbox" tabindex="0"></div></x-press-single>',
		);
		const label = field.querySelector('label') as HTMLLabelElement;
		const video = document.createElement('video');
		video.controls = true;
		label.append(video);
		const target = field.querySelector('[data-ref="target"]') as HTMLElement;

		video.click();

		expect(document.activeElement).not.toBe(target);
	});

	it('leaves a press on a link inside the label to the link', async () => {
		const field = await mountHost(
			'<x-press-single data-rui-aria-target="[data-ref=target]"><div data-ref="target" role="textbox" tabindex="0"></div></x-press-single>',
		);
		const label = field.querySelector('label') as HTMLLabelElement;
		const link = document.createElement('a');
		link.href = '#help';
		link.textContent = 'Help';
		label.append(' ', link);
		const target = field.querySelector('[data-ref="target"]') as HTMLElement;

		await userEvent.click(link);

		expect(document.activeElement).not.toBe(target);
	});
});
