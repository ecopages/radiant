import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './hero.css';
import { RbHero, RbHeroActions, RbHeroContent, RbHeroIntro, RbHeroMedia } from './hero';

const meta = {
	title: 'Blocks/Hero',
	component: RbHero,
	args: {
		eyebrow: 'Pottery studio',
		title: 'Clay, slowly',
		description: 'Evening classes for people who have never touched a wheel, and open hours for those who have.',
		actions: [
			<RuiButton href="#classes" size="lg">
				See the classes
			</RuiButton>,
			<RuiButton href="#visit" size="lg" variant="outline">
				Visit us
			</RuiButton>,
		],
	},
	argTypes: {
		align: { control: 'inline-radio', options: ['start', 'center'] },
		layout: { control: 'inline-radio', options: ['stacked', 'split'] },
	},
} satisfies Meta<typeof RbHero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Centered: Story = { args: { align: 'center', note: 'The first class is free.' } };

export const Split: Story = {
	args: { layout: 'split', media: <StoryPicture label="The studio at dusk" ratio="4 / 3" /> },
};

export const WithMediaBelow: Story = {
	args: { align: 'center', media: <StoryPicture label="The studio at dusk" ratio="21 / 9" /> },
};

export const TitleOnly: Story = { args: { eyebrow: undefined, description: undefined, actions: undefined } };

export const Composed: Story = {
	args: {
		title: undefined,
		eyebrow: undefined,
		description: undefined,
		actions: undefined,
		layout: 'split',
		children: [
			<RbHeroContent>
				<RbHeroIntro title="Clay, slowly" />
				<p>Three places left this term.</p>
				<RbHeroActions>
					<RuiButton href="#classes" size="lg">
						See the classes
					</RuiButton>
				</RbHeroActions>
			</RbHeroContent>,
			<RbHeroMedia>
				<StoryPicture label="The studio at dusk" ratio="4 / 3" />
			</RbHeroMedia>,
		],
	},
};

export const GitHubDark: Story = { args: Split.args, globals: { ruiTheme: 'github', ruiColorMode: 'dark' } };
