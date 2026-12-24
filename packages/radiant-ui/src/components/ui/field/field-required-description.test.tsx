import { afterEach, describe, expect, it } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from '../checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiTagGroup } from '../tag-group';
import { RuiTagGroup as RuiTagGroupElement } from '../tag-group/tag-group.script';
import { RuiField, RuiFieldDescription, RuiFieldError, RuiFieldElement } from './index';
void RuiCheckboxElement;
void RuiCheckboxGroupElement;
void RuiTagGroupElement;
void RuiFieldElement;

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-field');
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

describe('a description the author gave a control', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('an authored description survives the field', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				<input data-rui-control name="email" aria-describedby="authored-hint" />
				<p id="authored-hint">We never share it.</p>
				<RuiFieldDescription>Work address.</RuiFieldDescription>
				<RuiFieldError />
			</RuiField>,
		);
		await settled();
		const field = host.querySelector('rui-field') as RuiFieldElement;
		const input = host.querySelector('input')!;
		await expect.element(input).toHaveAccessibleDescription('We never share it. Work address.');

		field.error = 'Enter an address.';
		await settled();
		await expect.element(input).toHaveAccessibleDescription('We never share it. Work address. Enter an address.');

		field.error = '';
		await settled();
		await expect.element(input).toHaveAccessibleDescription('We never share it. Work address.');
	});

	it('stays when the field has nothing of its own to say', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField error="Enter an address.">
				<input data-rui-control name="email" aria-describedby="authored-hint" />
				<p id="authored-hint">We never share it.</p>
				<RuiFieldError />
			</RuiField>,
		);
		await settled();
		const field = host.querySelector('rui-field') as RuiFieldElement;
		const input = host.querySelector('input')!;

		field.error = '';
		await settled();

		expect(input.getAttribute('aria-describedby')).toBe('authored-hint');
	});

	it('drops the ids a server-side field wrote, whose elements this field renames', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				<input
					data-rui-control
					name="email"
					aria-describedby="authored-hint rui-field-r0123456789abcdef0123456789abcdef-desc"
				/>
				<p id="authored-hint">We never share it.</p>
				<RuiFieldDescription>Work address.</RuiFieldDescription>
			</RuiField>,
		);
		await settled();
		const description = host.querySelector('[data-rui-field-description]')!;

		expect(host.querySelector('input')!.getAttribute('aria-describedby')).toBe(`authored-hint ${description.id}`);
	});

	it('keeps an authored id that starts like the ids a field writes', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				<input data-rui-control name="email" aria-describedby="rui-field-help" />
				<p id="rui-field-help">We never share it.</p>
				<RuiFieldDescription>Work address.</RuiFieldDescription>
			</RuiField>,
		);
		await settled();
		const input = host.querySelector('input')!;

		await expect.element(input).toHaveAccessibleDescription('We never share it. Work address.');
	});

	it('drops the id of a controlled error region that is removed', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		root.render(
			<RuiField>
				<input data-rui-control name="email" />
				<div data-rui-field-error data-rui-field-error-controlled id="own-error">
					Taken.
				</div>
			</RuiField>,
		);
		await settled();
		const field = host.querySelector('rui-field') as RuiFieldElement;
		const input = host.querySelector('input')!;
		await expect.element(input).toHaveAccessibleDescription('Taken.');

		host.querySelector('#own-error')!.remove();
		field.required = true;
		await settled();

		expect(input.hasAttribute('aria-describedby')).toBe(false);
	});
});

describe('a required group in a RuiField', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	const checkboxes = (
		<RuiCheckboxGroup name="topics" label="Topics">
			<RuiCheckboxGroupControl>
				<RuiCheckbox value="news">News</RuiCheckbox>
			</RuiCheckboxGroupControl>
		</RuiCheckboxGroup>
	);
	const tags = <RuiTagGroup name="topics" label="Topics" tags={[{ value: 'news', label: 'News' }]} />;

	it.each([
		['checkbox group', checkboxes, '[data-checkbox-group-root]'],
		['tag group', tags, '[data-tag-list]'],
	])('says in the description of a %s that it is required, beside the field texts', async (_name, group, target) => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				{group}
				<RuiFieldDescription>Pick some.</RuiFieldDescription>
				<RuiFieldError />
			</RuiField>,
		);
		await settled();
		const field = host.querySelector('rui-field') as RuiFieldElement;
		const root = host.querySelector(target) as HTMLElement;
		await expect.element(root).toHaveAccessibleDescription('Pick some.');

		field.required = true;
		field.error = 'Pick one.';
		await settled();
		await expect.element(root).toHaveAccessibleDescription('Pick some. Pick one. Required');

		field.required = false;
		field.error = '';
		await settled();
		await expect.element(root).toHaveAccessibleDescription('Pick some.');
		expect(field.textContent).not.toContain('Required');
	});

	it.each([
		['checkbox group', checkboxes, '[data-checkbox-group-root]'],
		['tag group', tags, '[data-tag-list]'],
	])('takes the required state of a %s from a required rule', async (_name, group, target) => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(<RuiField rules={{ required: 'Pick one.' }}>{group}</RuiField>);
		await settled();

		await expect.element(host.querySelector(target) as HTMLElement).toHaveAccessibleDescription('Required');
	});

	it('keeps a required tag group required in a field that is not', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				<RuiTagGroup required name="topics" label="Topics" tags={[{ value: 'news', label: 'News' }]} />
				<RuiFieldDescription>Pick some.</RuiFieldDescription>
			</RuiField>,
		);
		await settled();
		const field = host.querySelector('rui-field') as RuiFieldElement;
		const list = host.querySelector('[data-tag-list]') as HTMLElement;
		await expect.element(list).toHaveAccessibleDescription('Pick some. Required');

		field.required = true;
		await settled();
		field.required = false;
		await settled();

		await expect.element(list).toHaveAccessibleDescription('Pick some. Required');
	});
});
