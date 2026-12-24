import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { StoryPicture } from '../../lib/story-media';
import './gallery.css';
import { RbGallery, RbGalleryCaption, RbGalleryIntro, RbGalleryItem, RbGalleryItems, RbGalleryMedia } from './gallery';

const meta = {
	title: 'Blocks/Gallery',
	component: RbGallery,
	args: {
		title: 'Around the studio',
		items: [
			{ media: <StoryPicture label="Shelves of drying bowls" />, caption: 'Drying, day two' },
			{ media: <StoryPicture label="Two wheels by a window" />, caption: 'The good light' },
			{ media: <StoryPicture label="A kiln with its door open" /> },
			{ media: <StoryPicture label="Glaze tests on a wall" />, caption: 'Forty-one blues' },
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbGallery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const PicturesOnly: Story = {
	args: { title: undefined, items: meta.args.items.map(({ media }) => ({ media })) },
};

export const Composed: Story = {
	args: {
		title: undefined,
		items: undefined,
		children: [
			<RbGalleryIntro title="Around the studio" />,
			<RbGalleryItems>
				<RbGalleryItem>
					<RbGalleryMedia>
						<StoryPicture label="Shelves of drying bowls" />
					</RbGalleryMedia>
					<RbGalleryCaption>
						Drying, day two. <a href="#bowls">See the bowls</a>
					</RbGalleryCaption>
				</RbGalleryItem>
				<RbGalleryItem>
					<RbGalleryMedia>
						<StoryPicture label="Two wheels by a window" />
					</RbGalleryMedia>
				</RbGalleryItem>
			</RbGalleryItems>,
		],
	},
};
