import { RbChronicle } from '@ecopages/radiant-blocks/chronicle';

export const ChronicleExample = () => (
	<RbChronicle
		title="Work"
		entries={[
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
		]}
	/>
);
