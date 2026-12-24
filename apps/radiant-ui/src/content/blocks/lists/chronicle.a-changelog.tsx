import { RbChronicle } from '@ecopages/radiant-blocks/chronicle';
import { Picture } from '../picture';

export const ChronicleAChangelog = () => (
	<RbChronicle
		title="What is new"
		entries={[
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
				media: <Picture label="The booking page" ratio="21 / 9" />,
			},
			{
				date: { value: '2026-01-15', label: '15 January 2026' },
				title: 'Firing reminders',
				body: <p>We write to you when your work is out of the kiln.</p>,
				labels: ['Email'],
			},
		]}
	/>
);
