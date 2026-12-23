import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './link-list.css';
import { RbLinkList } from './link-list';

const meta = {
	title: 'Blocks/Link List',
	component: RbLinkList,
	args: {
		title: 'Find me elsewhere',
		links: [
			{
				label: 'Photos',
				href: 'https://example.com/photos',
				rel: 'me',
				note: 'Mostly chairs, before and after.',
			},
			{ label: 'Newsletter', href: '#newsletter', note: 'One letter a month.' },
			{ label: 'Feed', href: '#feed' },
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbLinkList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Centered: Story = { args: { align: 'center' } };
