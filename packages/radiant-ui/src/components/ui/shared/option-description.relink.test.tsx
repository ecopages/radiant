import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from '../checkbox-group/checkbox-group.script';
import { RuiCombobox as RuiComboboxElement } from '../combobox/combobox.script';
import { RuiListbox as RuiListboxElement } from '../listbox/listbox.script';
import { RuiRadioGroup as RuiRadioGroupElement } from '../radio-group/radio-group.script';
import { RuiSelect as RuiSelectElement } from '../select/select.script';
import { describedViews } from './option-description.fixture';
void RuiCheckboxGroupElement;
void RuiComboboxElement;
void RuiListboxElement;
void RuiRadioGroupElement;
void RuiSelectElement;

async function settled(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

describe('an option description whose id changes in place', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(Object.entries(describedViews))('is linked again in a %s', async (_name, view) => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(view());
		await settled();
		const description = document.querySelector('[data-option-description]')!;
		const control = document.querySelector(`[aria-describedby="${description.id}"]`)!;

		description.id = 'renamed';
		await settled();

		expect(control.getAttribute('aria-describedby')).toBe('renamed');
	});
});
