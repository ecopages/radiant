import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbHero, RbHeroActions, RbHeroContent, RbHeroIntro, RbHeroMedia } from '@ecopages/radiant-blocks/hero';
import { Picture } from '../picture';

export const HeroComposed = () => (
	<RbHero layout="split">
		<RbHeroContent>
			<RbHeroIntro title="Clay, slowly" titleAs="h2" />
			<p>Three places left this term.</p>
			<RbHeroActions>
				<RuiButton href="#classes" size="lg">
					See the classes
				</RuiButton>
			</RbHeroActions>
		</RbHeroContent>
		<RbHeroMedia>
			<Picture label="The studio at dusk" ratio="4 / 3" />
		</RbHeroMedia>
	</RbHero>
);
