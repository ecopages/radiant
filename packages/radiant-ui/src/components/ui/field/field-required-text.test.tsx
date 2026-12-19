import { afterEach, describe, expect, it } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiTagGroup } from '../tag-group';
import { RuiTagGroup as RuiTagGroupElement } from '../tag-group/tag-group.script';
import { RuiField, RuiFieldElement } from './index';
void RuiCheckboxGroupElement;
void RuiTagGroupElement;
void RuiFieldElement;

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-field');
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

const textOf = (host: ParentNode) => host.querySelector('[data-rui-required-description]')?.textContent;

describe('the required text of a group in a RuiField', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each([
		['checkbox group', <RuiCheckboxGroup name="pets" options={[{ value: 'cat', label: 'Cat' }]} />],
		['tag group', <RuiTagGroup name="pets" tags={[{ value: 'cat', label: 'Cat' }]} />],
	])('is `requiredText` on a %s, also after it changes', async (_name, group) => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField required requiredText="Obligatoire">
				{group}
			</RuiField>,
		);
		await settled();
		expect(textOf(host)).toBe('Obligatoire');

		(host.querySelector('rui-field') as RuiFieldElement).requiredText = 'Pflichtfeld';
		await settled();

		expect(textOf(host)).toBe('Pflichtfeld');
	});

	it('leaves `requiredText` unset when the author sets none, and says `Required`', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField required>
				<RuiCheckboxGroup name="pets" options={[{ value: 'cat', label: 'Cat' }]} />
			</RuiField>,
		);
		await settled();

		expect((host.querySelector('rui-field') as RuiFieldElement).requiredText).toBeUndefined();
		expect(textOf(host)).toBe('Required');
	});

	it('is read from the `required-text` attribute of server markup', async () => {
		document.body.innerHTML = `
			<rui-field required required-text="Obligatoire">
				<rui-checkbox-group><div role="group" data-checkbox-group-root></div></rui-checkbox-group>
			</rui-field>`;
		await settled();

		expect(textOf(document.body)).toBe('Obligatoire');
	});
});
