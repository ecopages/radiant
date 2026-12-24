import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiRadioGroup as RuiRadioGroupElement } from '../radio-group/radio-group.script';
import { RuiRatingInput } from './rating-input';

const meta = {
	title: 'Components/Rating Input',
	component: RuiRatingInput,
	parameters: {
		radiant: {
			element: RuiRadioGroupElement,
			cssImports: ['./rating-input.css', '../radio-group/radio-group.css'],
		},
	},
	args: { name: 'score', label: 'Score', value: 3 },
} satisfies Meta<typeof RuiRatingInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { value: undefined } };

export const Disabled: Story = { args: { disabled: true } };
