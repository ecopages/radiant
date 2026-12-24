import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbSpotlight } from '@ecopages/radiant-blocks/spotlight';
import { Picture } from '../picture';

export const SpotlightPictureAtTheEnd = () => (
	<RbSpotlight
		title="Booking, by the hour"
		description="Your members choose a wheel and a time. You see who comes, and who has not paid."
		media={<Picture label="The booking page" />}
		actions={<RuiButton href="#try">Try it with your studio</RuiButton>}
		mediaSide="end"
	/>
);
