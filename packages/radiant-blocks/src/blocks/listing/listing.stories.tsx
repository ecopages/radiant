import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/chip/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './listing.css';
import {
	RbListing,
	RbListingCard,
	RbListingCardContent,
	RbListingCardHeader,
	RbListingCardMedia,
	RbListingCardTitle,
	RbListingDetails,
	RbListingGroup,
	RbListingGroupTitle,
	RbListingIntro,
	RbListingItem,
	RbListingItems,
	RbListingMore,
	RbListingSummary,
	RbListingText,
	RbListingTitle,
} from './listing';

const meta = {
	title: 'Blocks/Listing',
	component: RbListing,
	args: {
		title: 'Writing',
		items: [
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
		],
		more: <a href="#all">All posts</a>,
	},
	argTypes: {
		align: { control: 'inline-radio', options: ['start', 'center'] },
		arrangement: { control: 'inline-radio', options: ['list', 'compact', 'cards'] },
	},
} satisfies Meta<typeof RbListing>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Posts: Story = {};

export const PostsCompact: Story = {
	args: {
		arrangement: 'compact',
		items: meta.args.items.map(({ title, href, details }) => ({ title, href, details })),
	},
};

export const PostsByYear: Story = {
	args: {
		arrangement: 'compact',
		items: undefined,
		groups: [
			{
				title: '2026',
				items: meta.args.items.slice(0, 2).map(({ title, href, details }) => ({ title, href, details })),
			},
			{
				title: '2025',
				items: meta.args.items.slice(2).map(({ title, href, details }) => ({ title, href, details })),
			},
		],
	},
};

export const Projects: Story = {
	args: {
		title: 'Projects',
		description: 'Things I made and still use.',
		more: undefined,
		items: [
			{
				title: 'A clock with one hand',
				href: '#clock',
				details: '2025, oak and brass',
				summary: 'It is right to the nearest five minutes, which turns out to be enough.',
				media: <StoryPicture label="A round clock on a wall" />,
			},
			{
				title: 'Field recorder',
				href: '#recorder',
				details: '2024, electronics',
				summary: 'One button, one microphone, and a battery that lasts a season.',
				media: <StoryPicture label="A small recorder on a table" />,
			},
		],
	},
};

export const Events: Story = {
	args: {
		title: 'Coming up',
		arrangement: 'compact',
		more: undefined,
		items: [
			{ title: 'Wheel throwing for beginners', href: '#wheel', details: 'Thu 12 March, 18:30' },
			{ title: 'Glaze night', href: '#glaze', details: 'Fri 20 March, 19:00', labels: ['Two places left'] },
			{ title: 'Studio closed', details: 'Mon 23 March' },
		],
	},
};

export const Products: Story = {
	args: {
		title: 'From the shelf',
		description: 'Each piece is thrown and glazed here.',
		align: 'center',
		arrangement: 'cards',
		more: undefined,
		items: [
			{
				title: 'Morning cup',
				href: '#cup',
				details: '28 euro',
				summary: 'Holds a quarter of a litre, and warms the hand but does not burn it.',
				media: <StoryPicture label="A cup" />,
				labels: ['Dishwasher safe'],
			},
			{ title: 'Serving bowl', href: '#bowl', details: '64 euro', media: <StoryPicture label="A wide bowl" /> },
			{ title: 'Bud vase', href: '#vase', details: 'Sold out', media: <StoryPicture label="A narrow vase" /> },
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		items: undefined,
		more: undefined,
		children: [
			<RbListingIntro title="Writing" />,
			<RbListingItems>
				<RbListingItem>
					<RbListingText>
						<RbListingTitle href="#kiln">What a kiln teaches about waiting</RbListingTitle>
						<RbListingDetails>14 March 2026</RbListingDetails>
						<p>Read aloud at the spring open studio.</p>
						<RbListingSummary>Opening the door an hour early costs a week of work.</RbListingSummary>
					</RbListingText>
				</RbListingItem>
				<RbListingItem>
					<RbListingText>
						<RbListingTitle href="#chair">Repairing a wooden chair</RbListingTitle>
						<RbListingDetails>30 January 2026</RbListingDetails>
					</RbListingText>
				</RbListingItem>
			</RbListingItems>,
			<RbListingMore>
				<a href="#all">All posts</a>
			</RbListingMore>,
		],
	},
};

export const ComposedCards: Story = {
	args: {
		title: undefined,
		items: undefined,
		more: undefined,
		arrangement: 'cards',
		children: [
			<RbListingIntro title="From the shelf" />,
			<RbListingItems>
				<RbListingCard interactive>
					<RbListingCardMedia>
						<StoryPicture label="A cup" />
					</RbListingCardMedia>
					<RbListingCardHeader>
						<RbListingCardTitle href="#cup">Morning cup</RbListingCardTitle>
						<RbListingDetails>28 euro</RbListingDetails>
					</RbListingCardHeader>
					<RbListingCardContent>
						<RbListingSummary>Holds a quarter of a litre.</RbListingSummary>
					</RbListingCardContent>
				</RbListingCard>
				<RbListingCard>
					<RbListingCardHeader>
						<RbListingCardTitle href="#bowl">Serving bowl</RbListingCardTitle>
						<RbListingDetails>64 euro</RbListingDetails>
					</RbListingCardHeader>
					<RbListingCardContent>
						<a href="#care">How to care for it</a>
					</RbListingCardContent>
				</RbListingCard>
			</RbListingItems>,
		],
	},
};

export const ComposedGroups: Story = {
	args: {
		title: undefined,
		items: undefined,
		more: undefined,
		arrangement: 'compact',
		children: [
			<RbListingIntro title="Writing" />,
			<RbListingGroup>
				<RbListingGroupTitle>2026</RbListingGroupTitle>
				<RbListingItems>
					<RbListingItem>
						<RbListingText>
							<RbListingTitle as="h4" href="#kiln">
								What a kiln teaches about waiting
							</RbListingTitle>
							<RbListingDetails>14 March</RbListingDetails>
						</RbListingText>
					</RbListingItem>
				</RbListingItems>
			</RbListingGroup>,
		],
	},
};
