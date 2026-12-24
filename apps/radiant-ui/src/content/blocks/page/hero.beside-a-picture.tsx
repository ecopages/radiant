import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbHero } from '@ecopages/radiant-blocks/hero';
import { Picture } from '../picture';

export const HeroBesideAPicture = () => (
	<RbHero
		titleAs="h2"
		eyebrow="Pottery studio"
		title="Clay, slowly"
		description="Evening classes for people who have never touched a wheel, and open hours for those who have."
		actions={[
			<RuiButton href="#classes" size="lg">
				See the classes
			</RuiButton>,
			<RuiButton href="#visit" size="lg" variant="outline">
				Visit us
			</RuiButton>,
		]}
		layout="split"
		media={<Picture label="The studio at dusk" ratio="4 / 3" />}
	/>
);
