import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, expect, it } from 'vitest';
import { RuiField } from './field';
import { RuiForm } from './form';
import { RuiCombobox } from './combobox';
import { RuiListbox } from './listbox';
import { RuiSelect } from './select';
import { RuiTagGroup } from './tag-group';

const options = [
	{ value: 'news', label: 'News' },
	{ value: 'travel', label: 'Travel' },
	{ value: 'arts,design', label: 'Arts and design' },
];

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

async function mount(content: JsxRenderable): Promise<HTMLFormElement> {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(<form>{content}</form>);
	await new Promise(requestAnimationFrame);
	return host.querySelector('form')!;
}

it('lists all four controls and submits one entry per selected value', async () => {
	const form = await mount(
		<>
			<RuiSelect name="select" options={options} value="news" />
			<RuiCombobox name="combo" options={options} selectionMode="multiple" value={['news', 'travel']} />
			<RuiListbox
				id="standalone-list"
				name="list"
				options={options}
				selectionMode="multiple"
				value={['travel', 'arts,design']}
			/>
			<RuiTagGroup id="standalone-tags" name="tags" tags={options} value="travel" />
		</>,
	);

	expect(Array.from(form.elements, (element) => element.localName)).toEqual(
		expect.arrayContaining(['rui-select', 'rui-combobox', 'rui-listbox', 'rui-tag-group']),
	);
	expect(Array.from(new FormData(form))).toEqual([
		['select', 'news'],
		['combo', 'news'],
		['combo', 'travel'],
		['list', 'travel'],
		['list', 'arts,design'],
		['tags', 'travel'],
	]);
});

it('follows a disabled fieldset, keeps its legend exception and recovers on enable', async () => {
	const form = await mount(
		<fieldset disabled>
			<legend>
				<RuiListbox name="legend" options={options} value="news" />
			</legend>
			<RuiSelect name="select" options={options} value="news" />
			<RuiCombobox name="combo" options={options} value="news" />
			<RuiListbox id="standalone-list" name="list" options={options} value="news" />
			<RuiTagGroup id="standalone-tags" name="tags" tags={options} value="news" />
		</fieldset>,
	);
	const select = form.querySelector('rui-select')!;
	const trigger = select.querySelector<HTMLElement>('[data-select-trigger]')!;
	const list = form.querySelector<HTMLElement>('#standalone-list [role="option"][data-value="travel"]')!;
	const tag = form.querySelector<HTMLElement>('#standalone-tags [data-tag][data-value="travel"]')!;
	trigger.click();
	list.click();
	tag.click();
	expect(trigger.getAttribute('aria-expanded')).toBe('false');
	expect(trigger.tabIndex).toBe(-1);
	expect(list.getAttribute('aria-selected')).toBe('false');
	expect(tag.getAttribute('aria-selected')).toBe('false');
	expect(Array.from(new FormData(form))).toEqual([['legend', 'news']]);

	form.querySelector('fieldset')!.disabled = false;
	await new Promise(requestAnimationFrame);
	trigger.click();
	expect(trigger.getAttribute('aria-expanded')).toBe('true');
	expect(form.querySelector<HTMLInputElement>('rui-combobox input')?.disabled).toBe(false);
	expect(new FormData(form).get('tags')).toBe('news');
});

it('checks required selection, resets the default, and restores native state', async () => {
	const form = await mount(
		<>
			<RuiSelect name="select" options={options} value="news" required />
			<RuiCombobox name="combo" options={options} value="news" required />
			<RuiListbox id="standalone-list" name="list" options={options} value="news" required />
			<RuiTagGroup id="standalone-tags" name="tags" tags={options} value="news" required />
		</>,
	);
	const controls = [
		form.querySelector('rui-select')!,
		form.querySelector('rui-combobox')!,
		form.querySelector('#standalone-list') as HTMLElementTagNameMap['rui-listbox'],
		form.querySelector('#standalone-tags') as HTMLElementTagNameMap['rui-tag-group'],
	];
	for (const control of controls) control.value = [];
	await new Promise(requestAnimationFrame);
	expect(form.checkValidity()).toBe(false);
	expect(Array.from(new FormData(form))).toEqual([]);

	form.reset();
	expect(Array.from(new FormData(form))).toEqual([
		['select', 'news'],
		['combo', 'news'],
		['list', 'news'],
		['tags', 'news'],
	]);
	expect(form.checkValidity()).toBe(true);

	const state = new FormData();
	state.append('value', 'arts,design');
	for (const control of controls) {
		control.formStateRestoreCallback(state, 'restore');
	}
	expect(Array.from(new FormData(form))).toEqual([
		['select', 'arts,design'],
		['combo', 'arts,design'],
		['list', 'arts,design'],
		['tags', 'arts,design'],
	]);
	expect(form.checkValidity()).toBe(true);
});

it('resets to the markup selection when the browser restores another before the first update', async () => {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(
		<form>
			<RuiSelect name="topics" options={options} value="news" />
		</form>,
	);
	const select = host.querySelector('rui-select')!;
	const saved = new FormData();
	saved.append('value', 'travel');

	select.formStateRestoreCallback(saved, 'restore');
	await new Promise(requestAnimationFrame);
	const form = host.querySelector('form')!;
	expect(Array.from(new FormData(form))).toEqual([['topics', 'travel']]);

	form.reset();
	expect(Array.from(new FormData(form))).toEqual([['topics', 'news']]);
});

it('moves focus into a required standalone listbox or tag group when the browser reports it invalid', async () => {
	const form = await mount(
		<>
			<RuiListbox id="empty-list" name="list" options={options} required />
			<RuiTagGroup id="empty-tags" name="tags" tags={options} required />
		</>,
	);
	const list = form.querySelector<HTMLElement>('#empty-list')!;
	const tags = form.querySelector<HTMLElement>('#empty-tags')!;

	for (const [control, part] of [
		[list, '[role="option"]'],
		[tags, '[data-tag]'],
	] as const) {
		const others = [list, tags].filter((other) => other !== control);
		for (const other of others) other.setAttribute('disabled', '');
		(document.activeElement as HTMLElement | null)?.blur();
		expect(form.reportValidity()).toBe(false);
		expect(control.contains(document.activeElement) && document.activeElement?.matches(part)).toBe(true);
		for (const other of others) other.removeAttribute('disabled');
	}
});

it('reports the required message the page supplies and the English default otherwise', async () => {
	const form = await mount(
		<>
			<RuiSelect name="select" options={options} required />
			<RuiCombobox name="combo" options={options} required requiredMessage="Choisissez au moins une option." />
			<RuiListbox id="message-list" name="list" options={options} required requiredMessage="Bitte wählen." />
			<RuiTagGroup id="message-tags" name="tags" tags={options} required requiredMessage="Elige una." />
		</>,
	);
	const [select, combobox, list, tags] = ['rui-select', 'rui-combobox', '#message-list', '#message-tags'].map(
		(selector) =>
			form.querySelector(selector) as HTMLElement & { validationMessage: string; requiredMessage: string },
	);

	expect([select, combobox, list, tags].map((control) => control.validationMessage)).toEqual([
		'Select at least one option.',
		'Choisissez au moins une option.',
		'Bitte wählen.',
		'Elige una.',
	]);

	select.setAttribute('required-message', 'Seleccione una opción.');
	await new Promise(requestAnimationFrame);
	expect(select.requiredMessage).toBe('Seleccione una opción.');
	expect(select.validationMessage).toBe('Seleccione una opción.');
});

it('updates the form value before a tag group announces a removed tag', async () => {
	const form = await mount(<RuiTagGroup id="removable-tags" name="tags" tags={options} value={['news', 'travel']} />);
	const tags = form.querySelector<HTMLElement>('#removable-tags')!;
	const seen: FormDataEntryValue[][] = [];
	tags.addEventListener('rui-remove', () => seen.push(new FormData(form).getAll('tags')));

	tags.querySelector<HTMLElement>('[data-tag][data-value="news"] [data-tag-remove]')!.click();

	expect(seen).toEqual([['travel']]);
});

it('resets a later-named select to its initial selection', async () => {
	const form = await mount(<RuiSelect options={options} value={['arts,design']} />);
	const select = form.querySelector('rui-select')!;
	select.name = 'late-name';
	select.value = ['news'];
	await new Promise(requestAnimationFrame);
	expect(Array.from(new FormData(form))).toEqual([['late-name', 'news']]);
	form.reset();
	expect(Array.from(new FormData(form))).toEqual([['late-name', 'arts,design']]);
});

for (const disabled of [false, true]) {
	it(`leaves the parts of a select and a combobox out of the form ${disabled ? 'in a disabled fieldset' : 'in a plain form'}`, async () => {
		const form = await mount(
			<fieldset disabled={disabled}>
				<RuiSelect name="select" options={options} selectionMode="multiple" value={['news', 'travel']} />
				<RuiCombobox name="combo" options={options} selectionMode="multiple" value={['news', 'travel']} />
			</fieldset>,
		);
		await new Promise(requestAnimationFrame);

		expect(form.querySelectorAll('rui-listbox, rui-tag-group')).toHaveLength(0);
		expect(
			Array.from(form.elements, (element) => element.localName).filter((tag) => tag.startsWith('rui-')),
		).toEqual(['rui-select', 'rui-combobox']);
		expect(form.querySelectorAll('[role="option"]')).toHaveLength(options.length * 2);
		expect(form.querySelectorAll('[data-tag]').length).toBeGreaterThan(0);
		expect(Array.from(new FormData(form))).toEqual(
			disabled
				? []
				: [
						['select', 'news'],
						['select', 'travel'],
						['combo', 'news'],
						['combo', 'travel'],
					],
		);
	});
}

it('keeps the current store defaults on native reset inside a RuiForm', async () => {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(
		<RuiForm defaultValues={{ topics: ['news'] }}>
			<RuiField>
				<RuiSelect name="topics" options={options} />
			</RuiField>
		</RuiForm>,
	);
	await new Promise(requestAnimationFrame);

	host.querySelector('rui-form')!.defaultValues = { topics: ['travel'] };
	await new Promise(requestAnimationFrame);
	const form = host.querySelector('form')!;
	form.reset();
	await new Promise((resolve) => setTimeout(resolve, 0));
	expect(form.querySelector('rui-select')?.value).toEqual(['travel']);
	expect(Array.from(new FormData(form))).toEqual([['topics', 'travel']]);
});
