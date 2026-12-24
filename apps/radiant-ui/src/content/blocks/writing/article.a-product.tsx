import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbArticle } from '@ecopages/radiant-blocks/article';
import { Picture } from '../picture';

export const ArticleAProduct = () => (
	<RbArticle
		titleAs="h2"
		title="Morning cup"
		description="Holds a quarter of a litre, and warms the hand but does not burn it."
		details={['28 euro', 'Ships in three days']}
		media={<Picture label="A kiln with its door closed" ratio="21 / 9" />}
		eyebrow="Tableware"
		action={
			<RuiButton href="#buy" size="lg">
				Buy the cup
			</RuiButton>
		}
	/>
);
