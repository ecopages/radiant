import {
	RbGallery,
	RbGalleryCaption,
	RbGalleryIntro,
	RbGalleryItem,
	RbGalleryItems,
	RbGalleryMedia,
} from '@ecopages/radiant-blocks/gallery';
import { Picture } from '../picture';

export const GalleryComposed = () => (
	<RbGallery>
		<RbGalleryIntro title="Around the studio" />
		<RbGalleryItems>
			<RbGalleryItem>
				<RbGalleryMedia>
					<Picture label="Shelves of drying bowls" />
				</RbGalleryMedia>
				<RbGalleryCaption>
					Drying, day two. <a href="#bowls">See the bowls</a>
				</RbGalleryCaption>
			</RbGalleryItem>
			<RbGalleryItem>
				<RbGalleryMedia>
					<Picture label="Two wheels by a window" />
				</RbGalleryMedia>
			</RbGalleryItem>
		</RbGalleryItems>
	</RbGallery>
);
