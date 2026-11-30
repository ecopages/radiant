import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { createRoot } from '@ecopages/jsx';
import '../../../styles/styles.css';
import '../../../styles/themes/default.css';
import {
	RuiNumberField,
	RuiNumberFieldDecrementButton,
	RuiNumberFieldGroup,
	RuiNumberFieldIncrementButton,
	RuiNumberFieldInput,
	RuiNumberFieldSteppers,
} from './number-field';
import './number-field.script';

async function mount(steppers: boolean): Promise<HTMLInputElement> {
	const container = document.createElement('div');
	container.style.width = '16rem';
	document.body.append(container);
	createRoot(container).render(
		<RuiNumberField name="width">
			<RuiNumberFieldGroup>
				<RuiNumberFieldInput value={4} />
				{steppers ? (
					<RuiNumberFieldSteppers>
						<RuiNumberFieldDecrementButton />
						<RuiNumberFieldIncrementButton />
					</RuiNumberFieldSteppers>
				) : null}
			</RuiNumberFieldGroup>
		</RuiNumberField>,
	);
	await customElements.whenDefined('rui-number-field');
	await (container.querySelector('rui-number-field') as HTMLElement & { updateComplete: Promise<void> })
		.updateComplete;
	return container.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
}

/**
 * The input's pixels at rest and while the pointer is over it.
 *
 * @remarks Chromium draws the native spin buttons only while the input is hovered, so the two shots differ exactly
 * when the spin buttons show. The WebKit spin-button pseudo-elements cannot be read through `getComputedStyle`.
 */
async function restAndHover(input: HTMLInputElement): Promise<[string, string]> {
	const rest = await page.screenshot({ element: input, save: false });
	await userEvent.hover(input);
	const hovered = await page.screenshot({ element: input, save: false });
	await userEvent.unhover(input);
	return [rest, hovered];
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('RuiNumberField native spin buttons', () => {
	it('hides the native spin buttons when the field composes stepper buttons', async () => {
		const input = await mount(true);

		expect(getComputedStyle(input).appearance).toBe('textfield');
		const [rest, hovered] = await restAndHover(input);
		expect(hovered).toBe(rest);
	});

	it('keeps the native spin buttons when there are no stepper buttons', async () => {
		const input = await mount(false);

		expect(getComputedStyle(input).appearance).toBe('auto');
		const [rest, hovered] = await restAndHover(input);
		expect(hovered).not.toBe(rest);
	});
});
