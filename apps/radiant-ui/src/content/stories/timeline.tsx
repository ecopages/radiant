import { RuiIconCheck, RuiIconPlus } from '@ecopages/radiant-ui/icons';
import {
	RuiTimeline,
	RuiTimelineContent,
	RuiTimelineItem,
	RuiTimelineTime,
	RuiTimelineTitle,
} from '@ecopages/radiant-ui/timeline';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type TimelineArgs = { title: string };

export const meta = {
	args: { title: 'Opened the second workshop' },
	argTypes: { title: { control: { type: 'text' } } },
	render: (args) => (
		<RuiTimeline style="inline-size: min(100%, 30rem)">
			<RuiTimelineItem>
				<RuiTimelineTime dateTime="2026-03">March 2026</RuiTimelineTime>
				<RuiTimelineTitle>{args.title}</RuiTimelineTitle>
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
} satisfies DocsMeta<TimelineArgs>;

type Story = DocsStory<TimelineArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'timeline/default' } } });

export const Markers: Story = docsStory(meta, {
	parameters: { docs: { id: 'timeline/markers' } },
	render: () => (
		<RuiTimeline style="inline-size: min(100%, 30rem)">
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
});
