import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiAvatar } from '@ecopages/radiant-ui/avatar';
import '@ecopages/radiant-ui/avatar/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './people.css';
import {
	RbPeople,
	RbPeopleIntro,
	RbPeopleItems,
	RbPerson,
	RbPersonLink,
	RbPersonLinks,
	RbPersonName,
	RbPersonRole,
} from './people';

const meta = {
	title: 'Blocks/People',
	component: RbPeople,
	args: {
		title: 'Speakers',
		people: [
			{
				name: 'Ada Moretti',
				role: 'Repairs furniture',
				text: 'On glue that lets go when you ask it to.',
				media: <StoryPicture label="Portrait of Ada Moretti" ratio="1" />,
				links: [{ label: 'Website', href: '#ada' }],
			},
			{
				name: 'Grace Lindqvist',
				role: 'Tunes harpsichords',
				text: 'On listening for what is missing.',
				media: <StoryPicture label="Portrait of Grace Lindqvist" ratio="1" />,
			},
			{ name: 'To be announced', role: 'Closing talk' },
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbPeople>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Speakers: Story = {};

export const Team: Story = {
	args: {
		title: 'Who makes this',
		description: 'Three people and a kiln.',
		align: 'center',
		people: [
			{ name: 'Mira', role: 'Design', media: <RuiAvatar alt="" fallback="M" size="lg" /> },
			{ name: 'Jonas', role: 'Engineering', media: <RuiAvatar alt="" fallback="J" size="lg" /> },
			{ name: 'Priya', role: 'Studios', media: <RuiAvatar alt="" fallback="P" size="lg" /> },
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		people: undefined,
		children: [
			<RbPeopleIntro title="Speakers" />,
			<RbPeopleItems>
				<RbPerson>
					<RbPersonName>Ada Moretti</RbPersonName>
					<RbPersonRole>Repairs furniture</RbPersonRole>
					<p>Speaks on the second day.</p>
					<RbPersonLinks>
						<RbPersonLink href="#ada" label="Website" />
					</RbPersonLinks>
				</RbPerson>
				<RbPerson>
					<RbPersonName>To be announced</RbPersonName>
					<RbPersonRole>Closing talk</RbPersonRole>
				</RbPerson>
			</RbPeopleItems>,
		],
	},
};
