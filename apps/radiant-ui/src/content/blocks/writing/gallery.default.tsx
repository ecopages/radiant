import { RbGallery } from '@ecopages/radiant-blocks/gallery';
import { Picture } from '../picture';

export const GalleryExample = () => (
	<RbGallery
		title="Around the studio"
		items={[
			{ media: <Picture label="Shelves of drying bowls" />, caption: 'Drying, day two' },
			{ media: <Picture label="Two wheels by a window" />, caption: 'The good light' },
			{ media: <Picture label="A kiln with its door open" /> },
			{ media: <Picture label="Glaze tests on a wall" />, caption: 'Forty-one blues' },
		]}
	/>
);
