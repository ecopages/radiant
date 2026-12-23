import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardMedia, RuiCardTitle } from '@ecopages/radiant-ui/card';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './grid.css';
import { RbGrid, RbGridIntro, RbGridItem, RbGridItems } from './grid';

const meta = {
	title: 'Blocks/Grid',
	component: RbGrid,
	args: {
		title: 'From the kiln',
		items: [
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="Three mugs on a shelf" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#mugs">Mugs</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Thrown thin, glazed twice.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="A stack of bowls" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#bowls">Bowls</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>For soup, or for keys.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="A tall vase by a window" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#vases">Vases</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Tall enough for one branch.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="Plates drying on a rack" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#plates">Plates</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>No two quite round.</RuiCardContent>
			</RuiCard>,
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Shop: Story = {};

export const Features: Story = {
	args: {
		title: 'What you get',
		description: 'Everything in one place.',
		align: 'center',
		items: [
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Shared calendar</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Rooms and people on one page.</RuiCardContent>
			</RuiCard>,
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Reminders</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>The evening before, by email.</RuiCardContent>
			</RuiCard>,
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Export</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Your data, whenever you like.</RuiCardContent>
			</RuiCard>,
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		items: undefined,
		children: [
			<RbGridIntro title="From the kiln" />,
			<RbGridItems>
				<RbGridItem>
					<RuiCard interactive>
						<RuiCardHeader>
							<RuiCardTitle as="h3">
								<a href="#mugs">Mugs</a>
							</RuiCardTitle>
						</RuiCardHeader>
						<RuiCardContent>Thrown thin, glazed twice.</RuiCardContent>
					</RuiCard>
				</RbGridItem>
				<RbGridItem>
					<RuiCard interactive>
						<RuiCardHeader>
							<RuiCardTitle as="h3">
								<a href="#bowls">Bowls</a>
							</RuiCardTitle>
						</RuiCardHeader>
						<RuiCardContent>For soup, or for keys.</RuiCardContent>
					</RuiCard>
				</RbGridItem>
			</RbGridItems>,
			<p>
				<a href="#all">Everything from the kiln</a>
			</p>,
		],
	},
};
