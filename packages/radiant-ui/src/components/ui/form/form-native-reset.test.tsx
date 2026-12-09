import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, expect, it } from 'vitest';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from '../checkbox-group';
import { RuiCombobox } from '../combobox';
import { RuiDateInput } from '../date-input';
import { RuiField } from '../field';
import { RuiInput } from '../input';
import { RuiRadioGroup } from '../radio-group';
import { RuiSelect } from '../select';
import { RuiSwitch } from '../switch';
import { RuiForm } from './form';

const options = [
	{ value: 'news', label: 'News' },
	{ value: 'travel', label: 'Travel' },
];

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

async function mount(view: JsxRenderable): Promise<HTMLFormElement> {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(view);
	await new Promise(requestAnimationFrame);
	return host.querySelector('form')!;
}

async function settle(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise(requestAnimationFrame);
}

it('returns every control to the store defaults after the native reset of the form', async () => {
	const form = await mount(
		<RuiForm defaultValues={{ name: 'Ada', when: '2026-08-20', topics: ['news'] }}>
			<RuiField>
				<RuiInput name="name" />
			</RuiField>
			<RuiField>
				<RuiDateInput name="when" />
			</RuiField>
			<RuiField>
				<RuiSelect name="topics" options={options} />
			</RuiField>
		</RuiForm>,
	);
	const input = form.querySelector('input[name="name"]') as HTMLInputElement;
	const date = form.querySelector('rui-date-input') as HTMLElement & { value: string };
	const select = form.querySelector('rui-select') as HTMLElement & { value: string[] };
	input.value = 'Grace';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	date.value = '1999-01-01';
	select.value = ['travel'];
	await settle();

	form.reset();
	await settle();

	expect(input.value).toBe('Ada');
	expect(date.value).toBe('2026-08-20');
	expect(select.value).toEqual(['news']);
	expect(Array.from(new FormData(form))).toEqual([
		['name', 'Ada'],
		['when', '2026-08-20'],
		['topics', 'news'],
	]);
});

it('turns a switch and a checkbox that default on back on after the native reset of the form', async () => {
	const form = await mount(
		<RuiForm defaultValues={{ mentions: true, terms: true }}>
			<RuiField>
				<RuiSwitch name="mentions">Mentions</RuiSwitch>
			</RuiField>
			<RuiField>
				<RuiCheckbox name="terms">Terms</RuiCheckbox>
			</RuiField>
		</RuiForm>,
	);
	const toggle = form.querySelector('rui-switch') as HTMLElement & { checked: boolean };
	const checkbox = form.querySelector('rui-checkbox') as HTMLElement & { checked: boolean };
	for (const input of form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
		input.click();
	}
	await settle();
	expect(Array.from(new FormData(form))).toEqual([]);

	form.reset();
	await settle();

	expect(toggle.checked).toBe(true);
	expect(checkbox.checked).toBe(true);
	expect(Array.from(new FormData(form))).toEqual([
		['mentions', 'on'],
		['terms', 'on'],
	]);
});

it('returns a checkbox group and a radio group to the store defaults after the native reset of the form', async () => {
	const form = await mount(
		<RuiForm defaultValues={{ plan: 'b', topics: ['news'] }}>
			<RuiField>
				<RuiRadioGroup
					name="plan"
					options={[
						{ value: 'a', label: 'A' },
						{ value: 'b', label: 'B' },
					]}
				/>
			</RuiField>
			<RuiField>
				<RuiCheckboxGroup name="topics">
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="news">News</RuiCheckbox>
						<RuiCheckbox value="travel">Travel</RuiCheckbox>
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>
		</RuiForm>,
	);
	const group = form.querySelector('rui-checkbox-group') as HTMLElement & { value: string[] };
	(form.querySelector('input[type="radio"][value="a"]') as HTMLInputElement).click();
	(form.querySelector('input[type="checkbox"][value="travel"]') as HTMLInputElement).click();
	await settle();
	expect(Array.from(new FormData(form))).toEqual([
		['plan', 'a'],
		['topics', 'news'],
		['topics', 'travel'],
	]);

	form.reset();
	await settle();

	expect(group.value).toEqual(['news']);
	expect(Array.from(new FormData(form))).toEqual([
		['plan', 'b'],
		['topics', 'news'],
	]);
});

it('keeps text typed into a multiple Combobox after the reset and before the refresh', async () => {
	const form = await mount(
		<RuiForm defaultValues={{ topics: ['news'] }}>
			<RuiField>
				<RuiCombobox name="topics" selectionMode="multiple" options={options} />
			</RuiField>
		</RuiForm>,
	);
	const input = form.querySelector('[data-combobox-input]') as HTMLInputElement;

	form.reset();
	input.value = 'tra';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	await settle();

	expect(input.value).toBe('tra');
	expect(Array.from(new FormData(form))).toEqual([['topics', 'news']]);
});

it('keeps text typed into a multiple Combobox when the refresh restores a different selection', async () => {
	const form = await mount(
		<RuiForm defaultValues={{ topics: ['news'] }}>
			<RuiField>
				<RuiCombobox name="topics" selectionMode="multiple" options={options} />
			</RuiField>
		</RuiForm>,
	);
	const combobox = form.querySelector('rui-combobox') as HTMLElement & { value: string[] };
	const input = form.querySelector('[data-combobox-input]') as HTMLInputElement;
	(form.closest('rui-form') as HTMLElement & { defaultValues: Record<string, unknown> }).defaultValues = {
		topics: ['travel'],
	};
	await settle();

	form.reset();
	input.value = 'tra';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	await settle();

	expect(combobox.value).toEqual(['travel']);
	expect(input.value).toBe('tra');
});
