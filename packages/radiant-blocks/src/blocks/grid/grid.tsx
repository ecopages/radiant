import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbGridProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** Anything, such as cards or pictures, in the order they appear. Without any, the block renders nothing. */
		items: JsxRenderable[];
	};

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
	items,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbGridProps) {
	if (items.length === 0) return null;
	return (
		<section {...props} class={cx('rb-grid', align === 'center' && 'rb-grid--center', className)}>
			<div class="rb-grid__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<ul class="rb-grid__items" role="list">
					{items.map((item) => (
						<li class="rb-grid__item">{item}</li>
					))}
				</ul>
			</div>
		</section>
	);
}
