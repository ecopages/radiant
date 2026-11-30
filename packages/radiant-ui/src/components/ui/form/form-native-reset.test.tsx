import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, expect, it } from 'vitest';
import { RuiCombobox } from '../combobox';
import { RuiDateInput } from '../date-input';
import { RuiField } from '../field';
import { RuiInput } from '../input';
import { RuiSelect } from '../select';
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
