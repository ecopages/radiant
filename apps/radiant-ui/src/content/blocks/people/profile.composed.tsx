import {
	RbProfile,
	RbProfileContent,
	RbProfileIntro,
	RbProfileLink,
	RbProfileLinks,
	RbProfileMedia,
} from '@ecopages/radiant-blocks/profile';
import { Picture } from '../picture';

export const ProfileComposed = () => (
	<RbProfile>
		<RbProfileMedia>
			<Picture label="Portrait of Ada Moretti" ratio="1" />
		</RbProfileMedia>
		<RbProfileContent>
			<RbProfileIntro title="Ada Moretti" titleAs="h2" />
			<p>I repair furniture in the morning and write about it in the afternoon.</p>
			<RbProfileLinks>
				<RbProfileLink href="#feed" label="Feed" />
			</RbProfileLinks>
		</RbProfileContent>
	</RbProfile>
);
