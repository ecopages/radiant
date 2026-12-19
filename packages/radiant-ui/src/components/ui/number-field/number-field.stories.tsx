import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiForm } from '../form';
import { RuiLabel } from '../label';
import { RuiButton } from '../button';
import {
	RuiNumberField,
	RuiNumberFieldDecrementButton,
	RuiNumberFieldGroup,
	RuiNumberFieldIncrementButton,
	RuiNumberFieldInput,
	RuiNumberFieldSteppers,
} from './number-field';
import { RuiNumberField as RuiNumberFieldElement } from './number-field.script';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';

const meta = {
	title: 'Components/NumberField',
	component: RuiNumberField,
	parameters: {
		radiant: { element: RuiNumberFieldElement, cssImports: ['./number-field.css', '../label/label.css'] },
	},
	args: { value: 3, minValue: 0, maxValue: 10, step: 1, label: 'Quantity' },
} satisfies Meta<typeof RuiNumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

const getDecreaseButton = (canvas: HTMLElement) =>
	canvas.querySelector('[data-number-field-action="decrement"]') as HTMLButtonElement;
const getIncreaseButton = (canvas: HTMLElement) =>
	canvas.querySelector('[data-number-field-action="increment"]') as HTMLButtonElement;
const getInput = (canvas: HTMLElement) => canvas.querySelector('[data-number-field-input]') as HTMLInputElement;

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-number-field') as RuiNumberFieldElement;
		const input = getInput(canvasElement);

		await step('is a native number input that keeps its constraints', async () => {
			await expect(input).toHaveAttribute('type', 'number');
			await expect(input).toHaveAttribute('min', '0');
			await expect(input).toHaveAttribute('max', '10');
			await expect(input).toHaveAttribute('step', '1');
			await expect(input).toHaveValue(3);
		});

		await step('the host reads what the visitor types', async () => {
			await userEvent.clear(input);
			await userEvent.type(input, '7');
			await expect(host.value).toBe(7);
		});
	},
};

export const Composed: Story = {
	render: ({ value, ...args }) => (
		<RuiNumberField {...args}>
			<RuiNumberFieldGroup>
				<RuiNumberFieldInput value={value} />
				<RuiNumberFieldSteppers>
					<RuiNumberFieldDecrementButton />
					<RuiNumberFieldIncrementButton />
				</RuiNumberFieldSteppers>
			</RuiNumberFieldGroup>
		</RuiNumberField>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-number-field') as RuiNumberFieldElement;
		const input = getInput(canvasElement);

		await step('the steppers step the native input', async () => {
			await userEvent.click(getIncreaseButton(canvasElement));
			await expect(input).toHaveValue(4);
			await expect(host.value).toBe(4);
			await userEvent.click(getDecreaseButton(canvasElement));
			await userEvent.click(getDecreaseButton(canvasElement));
			await expect(input).toHaveValue(2);
		});

		await step('the input stops at its bounds', async () => {
			for (let index = 0; index < 5; index += 1) {
				await userEvent.click(getDecreaseButton(canvasElement));
			}
			await expect(input).toHaveValue(0);
		});
	},
};

export const SidesSteppers: Story = {
	args: { value: 120, minValue: 20, maxValue: 240, step: 1, label: 'Tempo', stepperLayout: 'sides' },
	render: ({ value, ...args }) => (
		<RuiNumberField {...args}>
			<RuiNumberFieldGroup>
				<RuiNumberFieldInput value={value} />
				<RuiNumberFieldSteppers>
					<RuiNumberFieldDecrementButton />
					<RuiNumberFieldIncrementButton />
				</RuiNumberFieldSteppers>
			</RuiNumberFieldGroup>
		</RuiNumberField>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-number-field') as RuiNumberFieldElement;
		const input = getInput(canvasElement);

		await step('the decrement sits before the input and the increment after it', async () => {
			const minus = getDecreaseButton(canvasElement).getBoundingClientRect();
			const field = input.getBoundingClientRect();
			const plus = getIncreaseButton(canvasElement).getBoundingClientRect();
			await expect(minus.right).toBeLessThanOrEqual(field.left + 0.5);
			await expect(field.right).toBeLessThanOrEqual(plus.left + 0.5);
		});

		await step('a typed number past a bound is clamped when it is committed', async () => {
			await userEvent.clear(input);
			await userEvent.type(input, '999');
			await userEvent.tab();
			await expect(host.value).toBe(240);
			await expect(input).toHaveValue(240);
		});
	},
};

export const CustomSteppers: Story = {
	args: {
		value: 5,
		minValue: 0,
		maxValue: 8,
		step: 1,
		label: 'Guests',
	},
	render: ({ value, ...args }) => (
		<RuiNumberField {...args} decrementAriaLabel="Remove guest" incrementAriaLabel="Add guest">
			<RuiNumberFieldGroup>
				<RuiNumberFieldInput value={value} />
				<RuiNumberFieldSteppers>
					<RuiNumberFieldDecrementButton>Remove</RuiNumberFieldDecrementButton>
					<RuiNumberFieldIncrementButton>Add</RuiNumberFieldIncrementButton>
				</RuiNumberFieldSteppers>
			</RuiNumberFieldGroup>
		</RuiNumberField>
	),
	play: async ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const input = getInput(canvasElement);

		await expect(getDecreaseButton(canvasElement)).toHaveTextContent('Remove');
		await expect(getIncreaseButton(canvasElement)).toHaveTextContent('Add');
		await userEvent.click(getIncreaseButton(canvasElement));
		await expect(input).toHaveValue(6);
	},
};

export const StepGrid: Story = {
	args: { value: 9, minValue: 0, maxValue: 10, step: 3, label: 'Multiples of three' },
	play: async ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const input = getInput(canvasElement);

		await expect(input.checkValidity()).toBe(true);
		await userEvent.clear(input);
		await userEvent.type(input, '10');
		await expect(input.validity.stepMismatch).toBe(true);
	},
};

export const AsField: Story = {
	render: () => (
		<RuiForm defaultValues={{ quantity: 1 }} mode="onSubmit">
			<RuiField rules={{ min: { value: 1, message: 'Minimum is 1' } }}>
				<RuiLabel>Quantity</RuiLabel>
				<RuiNumberField name="quantity" minValue={1} maxValue={10} value={1} />
				<RuiFieldDescription>Choose how many items to add.</RuiFieldDescription>
				<RuiFieldError />
			</RuiField>
			<RuiButton type="submit">Add to cart</RuiButton>
		</RuiForm>
	),
};
