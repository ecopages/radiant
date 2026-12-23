import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './spotlight.css';
import {
	RbSpotlight,
	RbSpotlightActions,
	RbSpotlightContent,
	RbSpotlightDetail,
	RbSpotlightDetails,
	RbSpotlightIntro,
	RbSpotlightMedia,
	RbSpotlightQuote,
} from './spotlight';

const meta = {
	title: 'Blocks/Spotlight',
	component: RbSpotlight,
	args: {
		eyebrow: 'New book',
		title: 'A Chair Is a Promise',
		description: 'Eleven repairs, and what each one said about the people who sat there.',
		media: <StoryPicture label="Cover of A Chair Is a Promise" ratio="4 / 5" />,
		details: ['192 pages', 'Paperback', '22 euro'],
		quote: { text: 'I fixed my kitchen stool on page forty.', source: 'Grace, reader' },
		actions: [
			<RuiButton href="#order">Order the book</RuiButton>,
			<RuiButton href="#sample" variant="outline">
				Read a chapter
			</RuiButton>,
		],
	},
	argTypes: { mediaSide: { control: 'inline-radio', options: ['start', 'end'] } },
} satisfies Meta<typeof RbSpotlight>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Book: Story = {};

export const Product: Story = {
	args: {
		eyebrow: undefined,
		title: 'Booking, by the hour',
		description: 'Your members choose a wheel and a time. You see who comes, and who has not paid.',
		media: <StoryPicture label="The booking page" />,
		mediaSide: 'end',
		details: undefined,
		quote: undefined,
		actions: <RuiButton href="#try">Try it with your studio</RuiButton>,
	},
};

export const Composed: Story = {
	args: {
		eyebrow: undefined,
		title: undefined,
		description: undefined,
		media: undefined,
		details: undefined,
		quote: undefined,
		actions: undefined,
		children: [
			<RbSpotlightMedia>
				<StoryPicture label="Cover of A Chair Is a Promise" ratio="4 / 5" />
			</RbSpotlightMedia>,
			<RbSpotlightContent>
				<RbSpotlightIntro title="A Chair Is a Promise" />
				<RbSpotlightQuote source="Grace, reader">I fixed my kitchen stool on page forty.</RbSpotlightQuote>
				<RbSpotlightDetails>
					<RbSpotlightDetail>192 pages</RbSpotlightDetail>
					<RbSpotlightDetail>22 euro</RbSpotlightDetail>
				</RbSpotlightDetails>
				<RbSpotlightActions>
					<RuiButton href="#order">Order the book</RuiButton>
				</RbSpotlightActions>
			</RbSpotlightContent>,
		],
	},
};
