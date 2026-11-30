import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, expect, it } from 'vitest';
import { FormStore } from '@/lib/form/form-store';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from '../checkbox-group';
import { RuiDateInput } from '../date-input';
import { RuiField, RuiFieldError } from '../field';
import { RuiNumberField } from '../number-field';
import { RuiSelect, RuiSelectTrigger } from '../select';
import { RuiTagGroup } from '../tag-group';
import { RuiForm } from './form';

let cleanup: (() => void) | undefined;

afterEach(() => cleanup?.());

async function mount(view: JsxRenderable): Promise<HTMLElement> {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(view);
	await new Promise(requestAnimationFrame);
	return host;
}

function ownStore(host: HTMLElement): FormStore {
	const store = host.querySelector('rui-form')?.formProvider.getContext().store;
	if (!(store instanceof FormStore)) {
		throw new Error('Expected a form with its own store');
	}
	return store;
}

it('paints a registered field once when the form publishes errors', async () => {
	const host = await mount(
		<RuiForm mode="all">
			<RuiField>
				<input data-rui-control name="email" />
			</RuiField>
		</RuiForm>,
	);
	const input = host.querySelector('input')!;
	const store = ownStore(host);
	store.markTouched('email');
	const observer = new MutationObserver(() => {});
	observer.observe(input, { attributeFilter: ['aria-invalid'] });
	try {
		store.setErrors('server', { email: { message: 'Already used' } });
		expect(input.getAttribute('aria-invalid')).toBe('true');
		expect(observer.takeRecords()).toHaveLength(1);
	} finally {
		observer.disconnect();
	}
});

it('touches a tag field when focus leaves the tag group', async () => {
	const host = await mount(
		<RuiForm mode="onTouched">
			<RuiField>
				<RuiTagGroup name="tags" tags={[{ value: 'news', label: 'News' }]} />
			</RuiField>
			<button type="button" data-next>
				Next
			</button>
		</RuiForm>,
	);
	const tag = host.querySelector<HTMLElement>('[data-tag]')!;
	tag.focus();
	expect(document.activeElement).toBe(tag);
	host.querySelector<HTMLButtonElement>('[data-next]')!.focus();
	expect(ownStore(host).touched.tags).toBe(true);
});

it('validates a required date only when focus leaves the date input', async () => {
	const host = await mount(
		<RuiForm mode="onBlur">
			<RuiField rules={{ required: 'Choose a date' }}>
				<RuiDateInput name="when" />
				<RuiFieldError />
			</RuiField>
			<button type="button" data-next>
				Next
			</button>
		</RuiForm>,
	);
	const segments = host.querySelectorAll<HTMLElement>('[data-date-segment]');
	segments[0].focus();
	segments[1].focus();
	expect(document.activeElement).toBe(segments[1]);
	expect(ownStore(host).touched.when).toBeFalsy();
	expect(host.querySelector<HTMLElement>('[data-rui-field-error]')?.hidden).toBe(true);

	host.querySelector<HTMLButtonElement>('[data-next]')!.focus();
	expect(ownStore(host).touched.when).toBe(true);
	await expect.poll(() => host.querySelector<HTMLElement>('[data-rui-field-error]')?.hidden).toBe(false);
});

it('keeps the accessible name of a number input in a field without a visible label', async () => {
	await mount(
		<RuiField>
			<RuiNumberField name="qty" label="Quantity" />
		</RuiField>,
	);
	expect(document.querySelector('rui-number-field input')?.getAttribute('aria-label')).toBe('Quantity');
});

it('keeps an authored accessible name when a managed target has no label prop', async () => {
	const host = await mount(
		<RuiField>
			<RuiSelect name="topic">
				<RuiSelectTrigger aria-label="Topic" />
			</RuiSelect>
		</RuiField>,
	);
	expect(host.querySelector('[data-select-trigger]')?.getAttribute('aria-label')).toBe('Topic');
});

it('submits composed checkboxes under the group name both natively and through the store', async () => {
	const submitted: unknown[] = [];
	const host = await mount(
		<RuiForm
			defaultValues={{ topics: ['news', 'travel'] }}
			onSubmit={(values) => {
				submitted.push(values);
			}}
		>
			<RuiField>
				<RuiCheckboxGroup name="topics">
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="news">News</RuiCheckbox>
						<RuiCheckbox value="travel" name="interests">
							Travel
						</RuiCheckbox>
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>
		</RuiForm>,
	);
	const form = host.querySelector('form')!;
	form.requestSubmit();
	await expect.poll(() => submitted).toEqual([{ topics: ['news', 'travel'] }]);
	expect(Array.from(new FormData(form))).toEqual([
		['topics', 'news'],
		['topics', 'travel'],
	]);

	host.querySelector('rui-checkbox-group')!.name = 'interests';
	await new Promise(requestAnimationFrame);
	expect(Array.from(new FormData(form))).toEqual([
		['interests', 'news'],
		['interests', 'travel'],
	]);
});
