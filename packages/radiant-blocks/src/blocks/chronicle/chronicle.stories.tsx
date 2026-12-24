import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/disclosure/styles.css';
import '@ecopages/radiant-ui/details/styles.css';
import '@ecopages/radiant-ui/chip/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/timeline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './chronicle.css';
import {
	RbChronicle,
	RbChronicleBody,
	RbChronicleDate,
	RbChronicleEntries,
	RbChronicleEntry,
	RbChronicleIntro,
	RbChronicleLabel,
	RbChronicleLabels,
	RbChronicleTitle,
} from './chronicle';

const meta = {
	title: 'Blocks/Chronicle',
	component: RbChronicle,
	args: {
		title: 'Work',
		entries: [
			{
				date: { value: '2021-04', label: 'April 2021' },
				until: { value: '2026-03', label: 'today' },
				title: 'Furniture repair, on my own',
				body: <p>Chairs, mostly. A few tables, and one harpsichord bench.</p>,
				labels: ['Wood', 'Upholstery'],
			},
			{
				date: { value: '2016', label: '2016' },
				until: { value: '2021', label: '2021' },
				title: 'Workshop lead at Moretti & Daughters',
				body: <p>Six people, two apprentices, and a van that never started in winter.</p>,
			},
			{ date: { value: '2015-09', label: 'September 2015' }, title: 'Certificate in cabinet making' },
		],
	},
} satisfies Meta<typeof RbChronicle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Career: Story = {};

export const Changelog: Story = {
	args: {
		title: 'What is new',
		entries: [
			{
				date: { value: '2026-03-02', label: '2 March 2026' },
				title: 'Booking by the hour',
				body: (
					<ul>
						<li>Choose a wheel, not only a day.</li>
						<li>Move a booking up to an hour before.</li>
					</ul>
				),
				fold: 'What changed',
				media: <StoryPicture label="The booking page" ratio="21 / 9" />,
			},
			{
				date: { value: '2026-01-15', label: '15 January 2026' },
				title: 'Firing reminders',
				body: <p>We write to you when your work is out of the kiln.</p>,
				labels: ['Email'],
			},
		],
	},
};

export const DayOfNotes: Story = {
	args: {
		title: 'Thursday',
		entries: [
			{ date: { value: '2026-03-12T08:10', label: '08:10' }, body: <p>Frost on the bench. Gloves today.</p> },
			{ date: { value: '2026-03-12T13:40', label: '13:40' }, body: <p>The leg fits. It took four tries.</p> },
			{
				date: { value: '2026-03-12T18:05', label: '18:05' },
				body: (
					<p>
						Reading <a href="#book">a book about glue</a>. It is better than it sounds.
					</p>
				),
			},
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		entries: undefined,
		children: [
			<RbChronicleIntro title="Work" />,
			<RbChronicleEntries>
				<RbChronicleEntry>
					<RbChronicleDate
						date={{ value: '2021-04', label: 'April 2021' }}
						until={{ value: '2026-03', label: 'today' }}
					/>
					<RbChronicleTitle>Furniture repair, on my own</RbChronicleTitle>
					<RbChronicleBody>
						<p>Chairs, mostly.</p>
						<a href="#bench">See the bench</a>
					</RbChronicleBody>
					<RbChronicleLabels>
						<RbChronicleLabel>Wood</RbChronicleLabel>
					</RbChronicleLabels>
				</RbChronicleEntry>
			</RbChronicleEntries>,
		],
	},
};
