import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/table/styles.css';
import './comparison.css';
import {
	RbComparison,
	RbComparisonCell,
	RbComparisonColumn,
	RbComparisonGroup,
	RbComparisonHead,
	RbComparisonMark,
	RbComparisonRow,
	RbComparisonTable,
} from './comparison';

const meta = {
	title: 'Blocks/Comparison',
	component: RbComparison,
	args: {
		title: 'What each membership gives you',
		description: 'Change or stop at the end of any month.',
		tableLabel: 'Memberships compared',
		featureLabel: 'Feature',
		yesLabel: 'Yes',
		noLabel: 'No',
		columns: ['Visitor', 'Member', 'Resident'],
		groups: [
			{
				title: 'Studio',
				rows: [
					{ label: 'Open hours a week', values: ['4', '20', 'Any time'] },
					{ label: 'A shelf of your own', values: [false, true, true] },
					{ label: 'A key to the door', values: [false, false, true] },
				],
			},
			{
				title: 'Materials',
				rows: [
					{ label: 'Clay included', values: ['1 bag', '2 bags', '4 bags'] },
					{ label: 'Glazes and firing', values: [true, true, true] },
				],
			},
		],
	},
} satisfies Meta<typeof RbComparison>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Memberships: Story = {};

export const Ungrouped: Story = {
	args: {
		title: undefined,
		description: undefined,
		columns: ['By hand', 'On the wheel'],
		groups: [
			{
				rows: [
					{ label: 'No experience needed', values: [true, false] },
					{ label: 'Weeks', values: ['4', '8'] },
				],
			},
		],
	},
};

export const FourColumns: Story = {
	args: {
		columns: ['Taster', 'Evenings', 'Weekends', 'Everything'],
		groups: [
			{
				rows: [
					{
						label: 'Cancellation',
						values: ['None', 'A week ahead', 'A week ahead', 'Same day'],
					},
					{ label: 'Guests', values: [false, false, true, true] },
					{ label: 'Internationally recognised certificate', values: [false, false, false, true] },
				],
			},
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		description: undefined,
		tableLabel: undefined,
		featureLabel: undefined,
		yesLabel: undefined,
		noLabel: undefined,
		columns: undefined,
		groups: undefined,
		children: (
			<RbComparisonTable label="Courses compared">
				<RbComparisonHead featureLabel="Course">
					<RbComparisonColumn>Hand building</RbComparisonColumn>
					<RbComparisonColumn>Wheel throwing</RbComparisonColumn>
				</RbComparisonHead>
				<RbComparisonGroup>
					<RbComparisonRow label="Good for a first visit">
						<RbComparisonCell>
							<RbComparisonMark included label="Yes" />
						</RbComparisonCell>
						<RbComparisonCell>
							<RbComparisonMark included={false} label="No" />
						</RbComparisonCell>
					</RbComparisonRow>
					<RbComparisonRow label="Price">
						<RbComparisonCell>
							<strong>90</strong> euro
						</RbComparisonCell>
						<RbComparisonCell>
							<strong>160</strong> euro
						</RbComparisonCell>
					</RbComparisonRow>
				</RbComparisonGroup>
			</RbComparisonTable>
		),
	},
};
