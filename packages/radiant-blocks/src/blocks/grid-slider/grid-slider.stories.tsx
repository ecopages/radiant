import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardMedia, RuiCardTitle } from '@ecopages/radiant-ui/card';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/scroll-area/styles.css';
import { StoryPicture } from '../../lib/story-media';
import '../../lib/arrows';
import './grid-slider.css';
import { RbGridSlider } from './grid-slider';

const meta = {
	title: 'Blocks/Grid slider',
	component: RbGridSlider,
	args: {
		title: 'Latest from the studio',
		label: 'Latest posts',
		previousLabel: 'Previous posts',
		nextLabel: 'Next posts',
		items: [
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="Glaze tests on a wall" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#glaze">Glaze notes</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Forty-one blues and one that worked.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="A wheel by a window" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#wheel">A new wheel</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>It is quieter than the old one.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="A table with cups" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#open">Open studio</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Saturday, with tea.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<StoryPicture label="A kiln with its door open" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#firing">The long firing</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Fourteen hours, watched in turns.</RuiCardContent>
			</RuiCard>,
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbGridSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Posts: Story = {};

export const Integrations: Story = {
	args: {
		title: 'Works with what you use',
		align: 'center',
		label: 'Integrations',
		previousLabel: undefined,
		nextLabel: undefined,
		items: [
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Calendar</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Bookings appear in yours.</RuiCardContent>
			</RuiCard>,
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Email</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Reminders from your address.</RuiCardContent>
			</RuiCard>,
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Payments</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Deposits taken at booking.</RuiCardContent>
			</RuiCard>,
		],
	},
};
