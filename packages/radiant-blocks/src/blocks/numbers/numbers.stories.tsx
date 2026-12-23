import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './numbers.css';
import { RbNumber, RbNumberLabel, RbNumberValue, RbNumbers, RbNumbersItems } from './numbers';

const meta = {
	title: 'Blocks/Numbers',
	component: RbNumbers,
	args: {
		numbers: [
			{ value: '214', label: 'chairs repaired' },
			{ value: '9', label: 'that could not be' },
			{ value: '1', label: 'harpsichord bench' },
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbNumbers>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Personal: Story = {};

export const Product: Story = {
	args: {
		title: 'Last year',
		align: 'center',
		numbers: [
			{ value: '38', label: 'studios' },
			{ value: '61,000', label: 'hours booked' },
			{ value: '4 min', label: 'to answer a message, on average' },
			{ value: '0', label: 'bowls lost' },
		],
	},
};

export const Composed: Story = {
	args: {
		numbers: undefined,
		children: [
			<RbNumbersItems>
				<RbNumber>
					<RbNumberLabel>chairs repaired</RbNumberLabel>
					<RbNumberValue>214</RbNumberValue>
				</RbNumber>
				<RbNumber>
					<RbNumberLabel>that could not be</RbNumberLabel>
					<RbNumberValue>9</RbNumberValue>
				</RbNumber>
			</RbNumbersItems>,
			<p>Counted by hand, on the wall by the door.</p>,
		],
	},
};
