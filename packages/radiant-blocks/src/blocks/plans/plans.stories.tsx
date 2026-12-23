import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './plans.css';
import { RbPlans } from './plans';

const meta = {
	title: 'Blocks/Plans',
	component: RbPlans,
	args: {
		title: 'What it costs',
		plans: [
			{
				name: 'Bench',
				price: '0 euro',
				per: 'for ever',
				text: 'For one person and one wheel.',
				includes: ['One wheel', 'Bookings for a week ahead'],
				action: (
					<RuiButton href="#bench" variant="outline">
						Start with Bench
					</RuiButton>
				),
			},
			{
				name: 'Studio',
				price: '29 euro',
				per: 'a month',
				text: 'For a studio with members.',
				badge: 'Most studios',
				includes: ['As many wheels as you have', 'Members and payments', 'Firing reminders'],
				action: <RuiButton href="#studio">Start with Studio</RuiButton>,
			},
		],
		note: 'Tax included. Stop whenever you like.',
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbPlans>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SideBySide: Story = {};

export const OnePrice: Story = {
	args: {
		title: 'One price',
		align: 'center',
		plans: [
			{
				name: 'A repaired chair',
				price: '80 euro',
				per: 'most of the time',
				includes: ['New glue in every joint', 'The missing screw'],
			},
		],
		note: undefined,
	},
};
