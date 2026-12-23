import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbSpotlightProps = RbRootProps &
	Omit<RbIntroProps, 'align'> & {
		/** Picture of it. */
		media: JsxRenderable;
		/** Side the picture is on, once there is room beside it. Default: `start`. */
		mediaSide?: 'start' | 'end';
		/** Date, price or place, already written the way they should read. */
		details?: JsxRenderable[];
		/** More about it, usually an `RbProse` or an `RbFacts`. */
		children?: JsxRenderable;
		/** A few words someone said about it. */
		quote?: { text: JsxRenderable; source: JsxRenderable };
		/** Links or buttons, such as one per shop. */
		actions?: JsxRenderable;
	};

/**
 * One project, book, product or event, beside its picture.
 *
 * @cssclass rb-spotlight - Root (`<section>`).
 * @cssclass rb-spotlight--media-end - Picture after the text.
 * @cssclass rb-spotlight__inner - Picture and text.
 * @cssclass rb-spotlight__media - Picture.
 * @cssclass rb-spotlight__content - Text.
 * @cssclass rb-spotlight__details - List of details.
 * @cssclass rb-spotlight__quote - Quote and its source (`<figure>`).
 * @cssclass rb-spotlight__actions - Row of links or buttons, which wraps.
 *
 * @cssprop --rb-spotlight-gap - Space between picture and text. Default: `--space-10`.
 * @cssprop --rb-spotlight-media - Share of the row the picture takes. Default: `1fr`, as much as the text.
 */
export function RbSpotlight({
	title,
	titleAs,
	eyebrow,
	description,
	media,
	mediaSide = 'start',
	details = [],
	children,
	quote,
	actions,
	class: className,
	...props
}: RbSpotlightProps) {
	return (
		<section {...props} class={cx('rb-spotlight', mediaSide === 'end' && 'rb-spotlight--media-end', className)}>
			<div class="rb-spotlight__inner">
				<div class="rb-spotlight__media">{media}</div>
				<div class="rb-spotlight__content">
					<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />
					{details.length > 0 ? (
						<ul class="rb-spotlight__details" role="list">
							{details.map((detail) => (
								<li>{detail}</li>
							))}
						</ul>
					) : null}
					{children}
					{quote ? (
						<figure class="rb-spotlight__quote">
							<blockquote>{quote.text}</blockquote>
							<figcaption>{quote.source}</figcaption>
						</figure>
					) : null}
					{actions ? <div class="rb-spotlight__actions">{actions}</div> : null}
				</div>
			</div>
		</section>
	);
}
