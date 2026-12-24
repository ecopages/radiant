import { RbListing } from '@ecopages/radiant-blocks/listing';

export const ListingExample = () => (
	<RbListing
		title="Writing"
		items={[
			{
				title: 'What a kiln teaches about waiting',
				href: '#kiln',
				details: <time datetime="2026-03-14">14 March 2026</time>,
				summary: 'Opening the door an hour early costs a week of work. I have done it twice.',
				labels: ['Clay', 'Patience'],
			},
			{
				title: 'Repairing a wooden chair',
				href: '#chair',
				details: <time datetime="2026-01-30">30 January 2026</time>,
				summary: 'Three clamps, one afternoon, and a joint that was never glued in the first place.',
			},
			{
				title: 'Notes on a small garden',
				href: '#garden',
				details: <time datetime="2025-10-02">2 October 2025</time>,
				summary: 'What grows on a north-facing balcony, from someone who tried most of it.',
			},
		]}
		more={<a href="#all">All posts</a>}
	/>
);
