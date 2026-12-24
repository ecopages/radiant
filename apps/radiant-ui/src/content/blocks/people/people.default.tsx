import { RbPeople } from '@ecopages/radiant-blocks/people';
import { Picture } from '../picture';

export const PeopleExample = () => (
	<RbPeople
		title="Speakers"
		people={[
			{
				name: 'Ada Moretti',
				role: 'Repairs furniture',
				text: 'On glue that lets go when you ask it to.',
				media: <Picture label="Portrait of Ada Moretti" ratio="1" />,
				links: [{ label: 'Website', href: '#ada' }],
			},
			{
				name: 'Grace Lindqvist',
				role: 'Tunes harpsichords',
				text: 'On listening for what is missing.',
				media: <Picture label="Portrait of Grace Lindqvist" ratio="1" />,
			},
			{ name: 'To be announced', role: 'Closing talk' },
		]}
	/>
);
