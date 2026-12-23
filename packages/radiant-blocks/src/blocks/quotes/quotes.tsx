import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbQuote = {
	text: JsxRenderable;
	/** Who said it. */
	source: JsxRenderable;
	/** What they do, or where they said it. */
	role?: JsxRenderable;
	/** Portrait, such as an avatar. */
	media?: JsxRenderable;
	/** Address of the original. */
	cite?: string;
};

export type RbQuotesProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** One quote stands large, several sit side by side. Without any, the block renders nothing. */
		quotes: RbQuote[];
	};

/**
 * What other people said, each with its source.
 *
 * @cssclass rb-quotes - Root (`<section>`).
 * @cssclass rb-quotes--single - One quote, set large.
 * @cssclass rb-quotes--center - Centered text.
 * @cssclass rb-quotes__inner - Heading and quotes.
 * @cssclass rb-quotes__items - Grid of quotes.
 * @cssclass rb-quotes__item - Quote and its source (`<figure>`).
 * @cssclass rb-quotes__text - Quote (`<blockquote>`).
 * @cssclass rb-quotes__source - Portrait, name and role.
 * @cssclass rb-quotes__role - Role.
 *
 * @cssprop --rb-quotes-column - Narrowest quote. Default: `17rem`.
 * @cssprop --rb-quotes-gap - Space between quotes. Default: `--space-8`.
 */
export function RbQuotes({
	quotes,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbQuotesProps) {
	if (quotes.length === 0) return null;
	return (
		<section
			{...props}
			class={cx(
				'rb-quotes',
				quotes.length === 1 && 'rb-quotes--single',
				align === 'center' && 'rb-quotes--center',
				className,
			)}
		>
			<div class="rb-quotes__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<div class="rb-quotes__items">
					{quotes.map((quote) => (
						<figure class="rb-quotes__item">
							<blockquote class="rb-quotes__text" cite={quote.cite}>
								{quote.text}
							</blockquote>
							<figcaption class="rb-quotes__source">
								{quote.media}
								<div>
									<div>{quote.source}</div>
									{quote.role ? <div class="rb-quotes__role">{quote.role}</div> : null}
								</div>
							</figcaption>
						</figure>
					))}
				</div>
			</div>
		</section>
	);
}
