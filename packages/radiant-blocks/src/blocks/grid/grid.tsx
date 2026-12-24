import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

/** The preset: the whole block from its props. */
export type RbGridPresetProps = Partial<RbIntroProps> & {
	/** Anything, such as cards or pictures, in the order they appear. Without any, the block renders nothing. */
	items: JsxRenderable[];
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbGridComposedProps = {
	/** `RbGridIntro` and `RbGridItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbGridIntro` included. Default: `start`. */
	align?: RbAlign;
	items?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbGridProps = RbRootProps & (RbGridPresetProps | RbGridComposedProps);

/**
 * Items of your own in as many columns as fit.
 *
 * @cssclass rb-grid - Root (`<section>`).
 * @cssclass rb-grid--center - Centered heading, items and text.
 * @cssclass rb-grid__inner - Heading and grid.
 * @cssclass rb-grid__items - Grid.
 * @cssclass rb-grid__item - One item, which is as tall as its row.
 *
 * @cssprop --rb-grid-column - Narrowest column. Default: `16rem`.
 * @cssprop --rb-grid-gap - Space between items. Default: `--space-5`.
 */
export function RbGrid({
	children,
	items,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbGridProps) {
	if (!children && !items?.length) return null;
	return (
		<section {...props} class={cx('rb-grid', align === 'center' && 'rb-grid--center', className)}>
			<div class="rb-grid__inner">
				{children ?? [
					<RbGridIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbGridItems>
						{items!.map((item) => (
							<RbGridItem>{item}</RbGridItem>
						))}
					</RbGridItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the items, or nothing when it has no part of one. */
export function RbGridIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The grid. Holds `RbGridItem` parts. */
export function RbGridItems({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-grid__items', className)} role="list" />;
}

export function RbGridItem({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <li {...props} class={cx('rb-grid__item', className)} />;
}
