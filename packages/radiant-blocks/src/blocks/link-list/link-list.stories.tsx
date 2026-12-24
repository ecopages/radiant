import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/item/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './link-list.css';
import {
	RbLinkList,
	RbLinkListIntro,
	RbLinkListItem,
	RbLinkListItems,
	RbLinkListLink,
	RbLinkListNote,
	RbLinkListText,
} from './link-list';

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

export const Composed: Story = {
	args: {
		title: undefined,
		links: undefined,
		children: [
			<RbLinkListIntro title="Find me elsewhere" />,
			<RbLinkListItems>
				<RbLinkListItem>
					<RbLinkListText>
						<RbLinkListLink href="#newsletter" label="Newsletter" />
						<RbLinkListNote>One letter a month.</RbLinkListNote>
					</RbLinkListText>
				</RbLinkListItem>
				<RbLinkListItem>
					<RbLinkListText>
						<RbLinkListLink href="#feed" label="Feed" />
					</RbLinkListText>
				</RbLinkListItem>
			</RbLinkListItems>,
			<p>Letters are answered too.</p>,
		],
	},
};
