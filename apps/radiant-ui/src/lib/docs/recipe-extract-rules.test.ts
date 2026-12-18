import { describe, expect, test } from 'vitest';
import type { ComponentRuleContext } from '@ecopages/docs-kit/config';
import { recipeFiles } from '@/components/recipe-patterns/recipe-files';
import { recipeExtractRules } from './recipe-extract-rules';

const rules = recipeExtractRules['@/components/recipe-patterns']!;

function context(props: Record<string, unknown>): ComponentRuleContext {
	return {
		element: { type: 'mdxJsxFlowElement', name: 'RecipeCode', attributes: [], children: [] },
		props,
		extract: () => [{ type: 'text', value: 'children' }],
		identityOf: () => undefined,
	};
}

describe('recipeExtractRules', () => {
	test('RecipeCode becomes one titled fence per source file of its pattern', () => {
		const files = recipeFiles('searchable-list', 'element');
		const nodes = rules.RecipeCode!(context({ recipe: 'searchable-list', pattern: 'element' }));

		expect(nodes).toEqual(
			files.map(({ label, source }) => ({
				type: 'code',
				lang: label.slice(label.lastIndexOf('.') + 1),
				meta: `title=${JSON.stringify(label)}`,
				value: source.replace(/\n$/, ''),
			})),
		);
		expect(nodes.length).toBeGreaterThan(1);
	});

	test('RecipeCode without literal props keeps its children', () => {
		expect(rules.RecipeCode!(context({ recipe: 'searchable-list' }))).toEqual([
			{ type: 'text', value: 'children' },
		]);
	});

	test('RecipeExample leaves nothing in the twin', () => {
		expect(rules.RecipeExample!(context({ recipe: 'swipe-card', pattern: 'element' }))).toEqual([]);
	});
});
