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
