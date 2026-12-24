import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { RuiDetails, RuiDetailsPanel, RuiDetailsSummary } from './details';

const meta = {
	title: 'Components/Details',
	component: RuiDetails,
	parameters: {
		radiant: { cssImports: ['../disclosure/disclosure.css', './details.css'] },
	},
	render: (args) => (
		<RuiDetails {...args}>
			<RuiDetailsSummary iconPosition="end">More about shipping</RuiDetailsSummary>
			<RuiDetailsPanel>Orders ship within 2 business days via tracked delivery.</RuiDetailsPanel>
		</RuiDetails>
	),
} satisfies Meta<typeof RuiDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement }) => {
		const details = canvasElement.querySelector('details')!;
		await expect(details.open).toBe(false);
		await userEvent.click(details.querySelector('summary')!);
		await expect(details.open).toBe(true);
	},
};

export const Exclusive: Story = {
	render: () => (
		<div>
			<RuiDetails name="faq" open>
				<RuiDetailsSummary>Shipping</RuiDetailsSummary>
				<RuiDetailsPanel>Delivered in 3 to 5 business days.</RuiDetailsPanel>
			</RuiDetails>
			<RuiDetails name="faq">
				<RuiDetailsSummary>Returns</RuiDetailsSummary>
				<RuiDetailsPanel>Free returns within 30 days.</RuiDetailsPanel>
			</RuiDetails>
		</div>
	),
};
