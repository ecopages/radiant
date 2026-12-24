import { RbListing } from '@ecopages/radiant-blocks/listing';

export const ListingEvents = () => (
	<RbListing
		title="Coming up"
		items={[
			{ title: 'Wheel throwing for beginners', href: '#wheel', details: 'Thu 12 March, 18:30' },
			{ title: 'Glaze night', href: '#glaze', details: 'Fri 20 March, 19:00', labels: ['Two places left'] },
			{ title: 'Studio closed', details: 'Mon 23 March' },
		]}
		arrangement="compact"
	/>
);
