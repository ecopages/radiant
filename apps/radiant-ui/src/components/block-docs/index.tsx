import { eco } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { CodeTabs } from '@/components/code-tabs';
import { BLOCK_EXAMPLES } from '@/content/block-examples';
import { exampleTab, stylesTab } from './block-sources';

export type BlockExampleProps = {
	/** The block's folder name, such as `site-header`. */
	block: string;
	/** The example's key in `BLOCK_EXAMPLES`. */
	example: string;
};

/**
 * A block shown at a wide or a narrow width, with the file that renders it.
 *
 * @remarks
 * Blocks answer to the width they are given, so the switch only changes the width of the box around it, with CSS. The
 * wide box is drawn smaller, because the column of a docs page is narrower than most pages a block goes on. Its
 * headings are left out of the page's table of contents.
 */
export const BlockExample = eco.component<BlockExampleProps, JsxRenderable>({
	dependencies: { components: [CodeTabs], stylesheets: ['./block-docs.css'] },
	render: ({ block, example }) => {
		const Example = BLOCK_EXAMPLES[block]![example]!;
		const name = `${block}-${example}-width`;
		return (
			<div class="block-example">
				<div class="block-example__box unstyled" data-toc-exclude="">
					<fieldset class="block-example__widths">
						<legend class="sr-only">Preview width</legend>
						<label class="block-example__width">
							<input type="radio" name={name} value="wide" checked />
							Wide
						</label>
						<label class="block-example__width">
							<input type="radio" name={name} value="narrow" />
							Narrow
						</label>
					</fieldset>
					<div class="block-example__scroll" role="region" aria-label="Preview" tabindex="0">
						<div class="block-example__stage">
							<Example />
						</div>
					</div>
				</div>
				<CodeTabs label="Example source" tabs={[exampleTab(block, example)]} />
			</div>
		);
	},
});

/** The stylesheets a block needs, as imports, read from the manifest of `@ecopages/radiant-blocks`. */
export const BlockStyles = eco.component<{ block: string }, JsxRenderable>({
	dependencies: { components: [CodeTabs] },
	render: ({ block }) => <CodeTabs label="Stylesheets" tabs={[stylesTab(block)]} />,
});

/** The first example of a block, small and out of reach: a picture of it for the overview. */
export const BlockThumbnail = eco.component<{ block: string }, JsxRenderable>({
	dependencies: { stylesheets: ['./block-docs.css'] },
	render: ({ block }) => {
		const Example = Object.values(BLOCK_EXAMPLES[block]!)[0]!;
		return (
			<div class="block-thumbnail" data-toc-exclude="" aria-hidden="true" inert>
				<div class="block-thumbnail__stage">
					<Example />
				</div>
			</div>
		);
	},
});
