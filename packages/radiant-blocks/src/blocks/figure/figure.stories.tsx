import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { StoryPicture } from '../../lib/story-media';
import './figure.css';
import { RbFigure, RbFigureCaption, RbFigureMedia } from './figure';

const meta = {
	title: 'Blocks/Figure',
	component: RbFigure,
	args: {
		media: <StoryPicture label="The studio at dusk" ratio="16 / 9" />,
		caption: 'The studio at dusk, before the lamps were replaced.',
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbFigure>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutCaption: Story = { args: { caption: undefined } };

export const Composed: Story = {
	args: {
		media: undefined,
		caption: undefined,
		children: [
			<RbFigureCaption>Before the lamps were replaced.</RbFigureCaption>,
			<RbFigureMedia>
				<StoryPicture label="The studio at dusk" ratio="16 / 9" />
			</RbFigureMedia>,
		],
	},
};
