import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { RuiIconCalendar, RuiIconCheck, RuiIconSearch } from '@ecopages/radiant-ui/icons';
import './points.css';
import { RbPoint, RbPointText, RbPointTitle, RbPoints, RbPointsIntro, RbPointsItems } from './points';

const meta = {
	title: 'Blocks/Points',
	component: RbPoints,
	args: {
		title: 'What I care about',
		points: [
			{ title: 'Repair before replacing', text: 'Most chairs need glue and an afternoon, not a landfill.' },
			{ title: 'Joints you can undo', text: 'The next person to fix it should not have to break it.' },
			{ title: 'A price before I start', text: 'You know what it costs, and you can say no.' },
		],
	},
	argTypes: {
		align: { control: 'inline-radio', options: ['start', 'center'] },
		arrangement: { control: 'inline-radio', options: ['plain', 'numbered'] },
	},
} satisfies Meta<typeof RbPoints>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

export const HowItWorks: Story = {
	args: {
		title: 'How it works',
		arrangement: 'numbered',
		points: [
			{ title: 'Choose a wheel', text: 'See which ones are free, by the hour.' },
			{ title: 'Come and make', text: 'Clay, tools and an apron are here.' },
			{ title: 'Pick it up fired', text: 'We write to you when it is out of the kiln.' },
		],
	},
};

export const WithIcons: Story = {
	args: {
		title: 'For studios',
		align: 'center',
		points: [
			{ title: 'Bookings', text: 'By the wheel and by the hour.', media: <RuiIconCalendar /> },
			{ title: 'Members', text: 'Find anyone in two letters.', media: <RuiIconSearch /> },
			{ title: 'Firings', text: 'Know what is done, and whose it is.', media: <RuiIconCheck /> },
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		points: undefined,
		children: [
			<RbPointsIntro title="What I care about" />,
			<RbPointsItems>
				<RbPoint>
					<RbPointTitle>Repair before replacing</RbPointTitle>
					<RbPointText>Most chairs need glue and an afternoon.</RbPointText>
				</RbPoint>
				<RbPoint>
					<RbPointTitle>A price before I start</RbPointTitle>
					<RbPointText>You know what it costs, and you can say no.</RbPointText>
					<a href="#prices">See the prices</a>
				</RbPoint>
			</RbPointsItems>,
		],
	},
};

export const ComposedSteps: Story = {
	args: {
		title: undefined,
		points: undefined,
		children: [
			<RbPointsIntro title="How it works" />,
			<RbPointsItems numbered>
				<RbPoint>
					<RbPointTitle>Choose a wheel</RbPointTitle>
					<RbPointText>See which ones are free, by the hour.</RbPointText>
				</RbPoint>
				<RbPoint>
					<RbPointTitle>Come and make</RbPointTitle>
					<RbPointText>Clay, tools and an apron are here.</RbPointText>
				</RbPoint>
			</RbPointsItems>,
		],
	},
};
