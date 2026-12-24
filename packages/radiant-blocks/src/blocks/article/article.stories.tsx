import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import '../prose/prose.css';
import { RbProse } from '../prose/prose';
import './article.css';
import {
	RbArticle,
	RbArticleAction,
	RbArticleBody,
	RbArticleDetail,
	RbArticleDetails,
	RbArticleHeader,
	RbArticleIntro,
} from './article';

const meta = {
	title: 'Blocks/Article',
	component: RbArticle,
	args: {
		title: 'What a kiln teaches about waiting',
		description: 'Opening the door an hour early costs a week of work. I have done it twice.',
		details: [<time datetime="2026-03-14">14 March 2026</time>, 'Four minutes to read'],
		media: <StoryPicture label="A kiln with its door closed" ratio="21 / 9" />,
		body: (
			<RbProse>
				<p>
					The dial says it is done. The room says it is not: you can still feel the heat from the doorway. So
					you make tea, and you do not look at the clock.
				</p>
				<h2>The first time</h2>
				<p>I was sure. The glaze cracked with a sound like ice on a lake, one piece after another.</p>
			</RbProse>
		),
	},
} satisfies Meta<typeof RbArticle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Post: Story = {};

export const Product: Story = {
	args: {
		eyebrow: 'Tableware',
		title: 'Morning cup',
		description: 'Holds a quarter of a litre, and warms the hand but does not burn it.',
		details: ['28 euro', 'Ships in three days'],
		body: undefined,
		action: (
			<RuiButton href="#buy" size="lg">
				Buy the cup
			</RuiButton>
		),
	},
};

export const TextOnly: Story = { args: { description: undefined, details: undefined, media: undefined } };

export const Composed: Story = {
	args: {
		title: undefined,
		description: undefined,
		details: undefined,
		media: undefined,
		action: undefined,
		body: undefined,
		children: [
			<RbArticleHeader>
				<RbArticleIntro title="Morning cup" />
				<RbArticleDetails>
					<RbArticleDetail>28 euro</RbArticleDetail>
					<RbArticleDetail>Ships in three days</RbArticleDetail>
				</RbArticleDetails>
			</RbArticleHeader>,
			<RbArticleAction>
				<RuiButton href="#buy">Buy the cup</RuiButton>
			</RbArticleAction>,
			<RbArticleBody>
				<p>Thrown thin and glazed twice. Each one comes out a little different.</p>
			</RbArticleBody>,
		],
	},
};
