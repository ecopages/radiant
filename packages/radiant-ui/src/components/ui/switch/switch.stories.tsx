import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiSwitch } from './switch';
import { RuiSwitch as RuiSwitchElement } from './switch.script';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';

const meta = {
	title: 'Components/Switch',
	component: RuiSwitch,
	parameters: { radiant: { element: RuiSwitchElement, cssImports: ['./switch.css', '../field/field.css'] } },
	args: {
		checked: false,
		disabled: false,
		children: 'Notifications',
	},
} satisfies Meta<typeof RuiSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

const getInput = (canvasElement: HTMLElement) =>
	canvasElement.querySelector('rui-switch input[role="switch"]') as HTMLInputElement;
const getLabel = (canvasElement: HTMLElement) =>
	canvasElement.querySelector('rui-switch .rui-switch__label') as HTMLElement;

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-switch') as HTMLElement;
		const input = getInput(canvasElement);
		const label = getLabel(canvasElement);

		await step('initial state is off', async () => {
			await expect(input).not.toBeChecked();
			await expect(input).toHaveAttribute('role', 'switch');
		});

		await step('clicking the visible label toggles via native label association', async () => {
			await userEvent.click(label);
			await expect(input).toBeChecked();
			await expect(host).toHaveAttribute('checked');
		});

		await step('a change event bubbles from the input and the host already holds the new state', async () => {
			const emissions: boolean[] = [];
			host.addEventListener('change', () => emissions.push(Reflect.get(host, 'checked')));
			await userEvent.click(label);
			await expect(emissions).toEqual([false]);
			await expect(input).not.toBeChecked();
		});
	},
};

export const On: Story = {
	args: { checked: true, children: 'Dark mode' },
};

export const Disabled: Story = {
	args: { disabled: true },
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const input = getInput(canvasElement);
		const label = getLabel(canvasElement);

		await step('a disabled switch cannot be activated', async () => {
			await expect(input).toBeDisabled();
			await userEvent.click(label);
			await expect(input).not.toBeChecked();
		});
	},
};

export const Keyboard: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const input = getInput(canvasElement);

		await step('Space toggles the switch', async () => {
			input.focus();
			await userEvent.keyboard(' ');
			await expect(input).toBeChecked();
			await userEvent.keyboard(' ');
			await expect(input).not.toBeChecked();
		});
	},
};

export const AsField: Story = {
	render: () => (
		<RuiField>
			<RuiSwitch name="notifications">Email notifications</RuiSwitch>
			<RuiFieldDescription>Receive product updates by email.</RuiFieldDescription>
			<RuiFieldError />
		</RuiField>
	),
};
