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
 * The widths a preview offers: `flex` fills the column and can be dragged narrower, the others are the width of a
 * screen.
 */
const PREVIEW_WIDTHS = [
	{ value: 'flex', label: 'Flex', icon: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4' },
	{
		value: 'mobile',
		label: 'Mobile 390',
		icon: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2',
	},
	{
		value: 'tablet',
		label: 'Tablet 768',
		icon: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2',
	},
	{
		value: 'desktop',
		label: 'Desktop 1280',
		icon: 'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 20h6M12 16v4',
	},
] as const;

/** A line icon beside its label, so it says nothing to a screen reader. */
const WidthIcon = ({ path }: { path: string }) => (
	<svg
		class="block-example__icon"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.75"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path d={path} />
	</svg>
);

/**
 * A block shown at the width of the column or of a screen, with the file that renders it.
 *
 * @remarks
 * Blocks answer to the width they are given, so the switch only changes the width of the box around it, with CSS. A
 * screen wider than the column of the docs page scrolls sideways, at its true size. The preview's headings are left out
 * of the page's table of contents.
 */
export const BlockExample = eco.component<BlockExampleProps, JsxRenderable>({
	dependencies: { components: [CodeTabs], stylesheets: ['./block-docs.css'], scripts: ['./block-arrows.script.ts'] },
	render: ({ block, example }) => {
		const Example = BLOCK_EXAMPLES[block]![example]!;
		const name = `${block}-${example}-width`;
		return (
			<div class="block-example">
				<div class="block-example__box unstyled" data-toc-exclude="">
					<fieldset class="block-example__widths">
						<legend class="sr-only">Preview width</legend>
						{PREVIEW_WIDTHS.map(({ value, label, icon }) => (
							<label class="block-example__width">
								<input type="radio" name={name} value={value} checked={value === 'flex'} />
								<WidthIcon path={icon} />
								{label}
							</label>
						))}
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
