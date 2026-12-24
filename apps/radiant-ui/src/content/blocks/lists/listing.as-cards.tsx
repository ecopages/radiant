import { RbListing } from '@ecopages/radiant-blocks/listing';
import { Picture } from '../picture';

export const ListingAsCards = () => (
	<RbListing
		title="Projects"
		items={[
			{
				title: 'A clock with one hand',
				href: '#clock',
				details: '2025, oak and brass',
				summary: 'It is right to the nearest five minutes, which turns out to be enough.',
				media: <Picture label="A round clock on a wall" />,
			},
			{
				title: 'Field recorder',
				href: '#recorder',
				details: '2024, electronics',
				summary: 'One button, one microphone, and a battery that lasts a season.',
				media: <Picture label="A small recorder on a table" />,
			},
		]}
		description="Things I made and still use."
	/>
);
