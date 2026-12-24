import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './profile.css';
import { RbProfile, RbProfileContent, RbProfileIntro, RbProfileLink, RbProfileLinks, RbProfileMedia } from './profile';

const meta = {
	title: 'Blocks/Profile',
	component: RbProfile,
	args: {
		title: 'Ada Moretti',
		description: 'I repair furniture in the morning and write about it in the afternoon.',
		media: <StoryPicture label="Portrait of Ada Moretti" ratio="1" />,
		links: [
			{ label: 'Email', href: 'mailto:ada@example.com' },
			{ label: 'Photos', href: 'https://example.com/photos', rel: 'me' },
			{ label: 'Feed', href: '#feed' },
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbProfile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Centered: Story = { args: { align: 'center' } };

export const WithoutPortrait: Story = { args: { media: undefined, links: undefined } };

export const Composed: Story = {
	args: {
		title: undefined,
		description: undefined,
		media: undefined,
		links: undefined,
		children: [
			<RbProfileMedia>
				<StoryPicture label="Portrait of Ada Moretti" ratio="1" />
			</RbProfileMedia>,
			<RbProfileContent>
				<RbProfileIntro title="Ada Moretti" />
				<p>I repair furniture in the morning and write about it in the afternoon.</p>
				<RbProfileLinks>
					<RbProfileLink href="#feed" label="Feed" />
				</RbProfileLinks>
			</RbProfileContent>,
		],
	},
};
