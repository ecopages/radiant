import type { Code } from 'mdast';
import type { ComponentRules } from '@ecopages/docs-kit/config';
import { recipeFiles, type RecipePatternId } from '@/components/recipe-patterns/recipe-files';

const RECIPE_PATTERNS: readonly RecipePatternId[] = ['element', 'component', 'controller', 'plain'];

function isRecipePattern(value: unknown): value is RecipePatternId {
	return RECIPE_PATTERNS.some((pattern) => pattern === value);
}

/**
 * How the Markdown twin of a page reads the recipe components: a `RecipeCode` becomes one fenced block per source
 * file of its pattern, and a `RecipeExample`, a live example whose markup is a file of `RecipeCode`, becomes nothing.
 *
 * @remarks
 * Recipe pages carry no code in fences; the site reads it from the recipe files when it renders, so the twin reads
 * the same files. A `RecipeCode` whose props are not literals keeps its text children, as an unknown component does.
 */
export const recipeExtractRules: ComponentRules = {
	'@/components/recipe-patterns': {
		RecipeCode: ({ props, extract }) => {
			const { recipe, pattern } = props;
			if (typeof recipe !== 'string' || !isRecipePattern(pattern)) return extract();
			return recipeFiles(recipe, pattern).map(({ label, source }): Code => ({
				type: 'code',
				lang: label.slice(label.lastIndexOf('.') + 1),
				meta: `title=${JSON.stringify(label)}`,
				value: source.replace(/\n$/, ''),
			}));
		},
		RecipeExample: () => [],
	},
};
