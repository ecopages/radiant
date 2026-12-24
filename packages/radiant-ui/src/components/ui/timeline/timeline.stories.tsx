import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiIconCheck, RuiIconPlus } from '@/lib/icons';
import { RuiTimeline, RuiTimelineContent, RuiTimelineItem, RuiTimelineTime, RuiTimelineTitle } from './timeline';

const meta = {
	title: 'Components/Timeline',
	component: RuiTimeline,
	parameters: { radiant: { cssImports: ['./timeline.css', '../headline/headline.css'] } },
} satisfies Meta<typeof RuiTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	render: () => (
		<RuiTimeline class="max-w-lg">
			<RuiTimelineItem>
				<RuiTimelineTime dateTime="2026-03">March 2026</RuiTimelineTime>
				<RuiTimelineTitle>Opened the second workshop</RuiTimelineTitle>
				<RuiTimelineContent>Twice the space, and a kiln that fits a whole table set.</RuiTimelineContent>
			</RuiTimelineItem>
			<RuiTimelineItem>
				<RuiTimelineTime dateTime="2024-09">September 2024</RuiTimelineTime>
				<RuiTimelineTitle>First class for beginners</RuiTimelineTitle>
				<RuiTimelineContent>Eight people and one broken wheel.</RuiTimelineContent>
			</RuiTimelineItem>
			<RuiTimelineItem>
				<RuiTimelineTime dateTime="2023">2023</RuiTimelineTime>
				<RuiTimelineTitle>Started in a garage</RuiTimelineTitle>
			</RuiTimelineItem>
		</RuiTimeline>
	),
};

export const Markers: Story = {
	render: () => (
		<RuiTimeline class="max-w-lg">
			<RuiTimelineItem marker={<RuiIconPlus />}>
				<RuiTimelineContent>Ada opened the request.</RuiTimelineContent>
				<RuiTimelineTime dateTime="2026-03-14T09:12">09:12</RuiTimelineTime>
			</RuiTimelineItem>
			<RuiTimelineItem>
				<RuiTimelineContent>Grace asked for a change.</RuiTimelineContent>
				<RuiTimelineTime dateTime="2026-03-14T10:40">10:40</RuiTimelineTime>
			</RuiTimelineItem>
			<RuiTimelineItem marker={<RuiIconCheck />}>
				<RuiTimelineContent>Katherine approved it.</RuiTimelineContent>
				<RuiTimelineTime dateTime="2026-03-14T11:05">11:05</RuiTimelineTime>
			</RuiTimelineItem>
		</RuiTimeline>
	),
};
