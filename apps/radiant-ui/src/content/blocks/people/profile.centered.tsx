import { RbProfile } from '@ecopages/radiant-blocks/profile';
import { Picture } from '../picture';

export const ProfileCentered = () => (
	<RbProfile
		title="Ada Moretti"
		description="I repair furniture in the morning and write about it in the afternoon."
		media={<Picture label="Portrait of Ada Moretti" ratio="1" />}
		links={[
			{ label: 'Email', href: 'mailto:ada@example.com' },
			{ label: 'Photos', href: 'https://example.com/photos', rel: 'me' },
			{ label: 'Feed', href: '#feed' },
		]}
		align="center"
	/>
);
