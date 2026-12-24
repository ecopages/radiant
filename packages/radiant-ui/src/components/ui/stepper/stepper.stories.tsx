import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiStepper } from './stepper';

const meta = {
	title: 'Components/Stepper',
	component: RuiStepper,
	parameters: { radiant: { cssImports: ['./stepper.css'] } },
	args: {
		current: 1,
		steps: [
			{ label: 'Account', description: 'Your name and email', href: '#account' },
			{ label: 'Address', description: 'Where we deliver' },
			{ label: 'Payment', description: 'Card or bank transfer' },
		],
	},
} satisfies Meta<typeof RuiStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Vertical: Story = { args: { orientation: 'vertical' } };

export const Complete: Story = { args: { current: 3 } };
