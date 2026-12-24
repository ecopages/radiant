import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardTitle } from '@ecopages/radiant-ui/card';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/scroll-area/styles.css';
import { StoryPicture } from '../../lib/story-media';
import '../../lib/arrows';
import './slider.css';
import { RbSlider, RbSliderIntro, RbSliderItem, RbSliderTrack } from './slider';

const meta = {
	title: 'Blocks/Slider',
	component: RbSlider,
	args: {
		title: 'Recent talks',
		label: 'Recent talks',
		previousLabel: 'Previous talks',
		nextLabel: 'Next talks',
		items: [
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#repair">On repair</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Why a chair is never finished.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#glue">Slow glue</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Waiting as part of the work.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#strings">Old strings</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Tuning by ear in a loud room.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#parts">Spare parts</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>What to keep and what to let go.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#sharpening">Sharpening</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>An hour that saves a week.</RuiCardContent>
			</RuiCard>,
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Talks: Story = {};

export const ProductScreens: Story = {
	args: {
		title: 'A look inside',
		align: 'center',
		label: 'Screens of the app',
		previousLabel: undefined,
		nextLabel: undefined,
		items: [
			<StoryPicture label="The calendar of a week" />,
			<StoryPicture label="A booking being made" />,
			<StoryPicture label="The list of rooms" />,
			<StoryPicture label="A reminder on a phone" />,
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		label: undefined,
		previousLabel: undefined,
		nextLabel: undefined,
		items: undefined,
		children: [
			<RbSliderIntro title="Recent talks" />,
			<RbSliderTrack label="Recent talks" previousLabel="Previous talks" nextLabel="Next talks">
				<RbSliderItem>
					<RuiCard interactive>
						<RuiCardHeader>
							<RuiCardTitle as="h3">
								<a href="#repair">On repair</a>
							</RuiCardTitle>
						</RuiCardHeader>
						<RuiCardContent>Why a chair is never finished.</RuiCardContent>
					</RuiCard>
				</RbSliderItem>
				<RbSliderItem>
					<RuiCard interactive>
						<RuiCardHeader>
							<RuiCardTitle as="h3">
								<a href="#glue">Slow glue</a>
							</RuiCardTitle>
						</RuiCardHeader>
						<RuiCardContent>Waiting as part of the work.</RuiCardContent>
					</RuiCard>
				</RbSliderItem>
				<RbSliderItem>
					<RuiCard interactive>
						<RuiCardHeader>
							<RuiCardTitle as="h3">
								<a href="#strings">Old strings</a>
							</RuiCardTitle>
						</RuiCardHeader>
						<RuiCardContent>Tuning by ear in a loud room.</RuiCardContent>
					</RuiCard>
				</RbSliderItem>
				<RbSliderItem>
					<RuiCard interactive>
						<RuiCardHeader>
							<RuiCardTitle as="h3">
								<a href="#parts">Spare parts</a>
							</RuiCardTitle>
						</RuiCardHeader>
						<RuiCardContent>What to keep and what to let go.</RuiCardContent>
					</RuiCard>
				</RbSliderItem>
			</RbSliderTrack>,
			<p>
				<a href="#talks">All talks</a>
			</p>,
		],
	},
};
