import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RbArticle,
	RbArticleAction,
	RbArticleBody,
	RbArticleDetail,
	RbArticleDetails,
	RbArticleHeader,
	RbArticleIntro,
} from '@ecopages/radiant-blocks/article';

export const ArticleComposed = () => (
	<RbArticle>
		<RbArticleHeader>
			<RbArticleIntro title="Morning cup" titleAs="h2" />
			<RbArticleDetails>
				<RbArticleDetail>28 euro</RbArticleDetail>
				<RbArticleDetail>Ships in three days</RbArticleDetail>
			</RbArticleDetails>
		</RbArticleHeader>
		<RbArticleAction>
			<RuiButton href="#buy">Buy the cup</RuiButton>
		</RbArticleAction>
		<RbArticleBody>
			<p>Thrown thin and glazed twice. Each one comes out a little different.</p>
		</RbArticleBody>
	</RbArticle>
);
