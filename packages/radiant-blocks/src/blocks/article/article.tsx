import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbArticleProps = RbRootProps &
	Omit<RbIntroProps, 'align'> & {
		/** Date, author, price or place, already written the way they should read. */
		details?: JsxRenderable[];
		/** A picture or a video, between the heading and the body. */
		media?: JsxRenderable;
		/** Body, usually an `RbProse`. */
		children?: JsxRenderable;
		/** After the body, such as a link to buy or to book. */
		action?: JsxRenderable;
	};

/**
 * One post, book, product, talk or event, in full.
 *
 * @cssclass rb-article - Root (`<article>`).
 * @cssclass rb-article__inner - Column of the parts.
 * @cssclass rb-article__header - Heading and details.
 * @cssclass rb-article__details - List of details.
 * @cssclass rb-article__media - Picture or video.
 * @cssclass rb-article__body - Body.
 * @cssclass rb-article__action - After the body.
 *
 * @cssprop --rb-article-gap - Space between the parts. Default: `--space-8`.
 * @cssprop --rb-article-measure - Widest text. Default: `42rem`.
 */
export function RbArticle({
	title,
	titleAs = 'h1',
	eyebrow,
	description,
	details = [],
	media,
	children,
	action,
	class: className,
	...props
}: RbArticleProps) {
	return (
		<article {...props} class={cx('rb-article', className)}>
			<div class="rb-article__inner">
				<header class="rb-article__header">
					<Intro size="xl" title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />
					{details.length > 0 ? (
						<ul class="rb-article__details" role="list">
							{details.map((detail) => (
								<li>{detail}</li>
							))}
						</ul>
					) : null}
				</header>
				{media ? <div class="rb-article__media">{media}</div> : null}
				{children ? <div class="rb-article__body">{children}</div> : null}
				{action ? <div class="rb-article__action">{action}</div> : null}
			</div>
		</article>
	);
}
