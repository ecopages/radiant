import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbQuoteData = {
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

/** The preset: the whole block from its props. */
export type RbQuotesPresetProps = Partial<RbIntroProps> & {
	/** One quote stands large, several sit side by side. Without any, the block renders nothing. */
	quotes: RbQuoteData[];
	single?: never;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbQuotesComposedProps = {
	/** `RbQuotesIntro` and `RbQuotesItems`, or anything else between them. */
	children: JsxRenderable;
	/** Sets the one quote large. The preset does this for a list of one. */
	single?: boolean;
	/** Side the parts line up on. `RbQuotesIntro` takes its own. Default: `start`. */
	align?: RbAlign;
	quotes?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbQuotesProps = RbRootProps & (RbQuotesPresetProps | RbQuotesComposedProps);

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
	children,
	quotes,
	single = quotes?.length === 1,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbQuotesProps) {
	if (!children && !quotes?.length) return null;
	return (
		<section
			{...props}
			class={cx('rb-quotes', single && 'rb-quotes--single', align === 'center' && 'rb-quotes--center', className)}
		>
			<div class="rb-quotes__inner">
				{children ?? [
					<RbQuotesIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbQuotesItems>
						{quotes!.map((quote) => (
							<RbQuote>
								<RbQuoteText cite={quote.cite}>{quote.text}</RbQuoteText>
								<RbQuoteSource media={quote.media} role={quote.role}>
									{quote.source}
								</RbQuoteSource>
							</RbQuote>
						))}
					</RbQuotesItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the quotes, or nothing when it has no part of one. */
export function RbQuotesIntro(props: Partial<RbIntroProps>) {
	return <Intro {...props} />;
}

/** The grid of quotes. Holds `RbQuote` parts. */
export function RbQuotesItems({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-quotes__items', className)} />;
}

/** One quote and its source, as a `<figure>`. */
export function RbQuote({ class: className, ...props }: RbPartProps) {
	return <figure {...props} class={cx('rb-quotes__item', className)} />;
}

/** What was said. `cite` is the address of the original. */
export function RbQuoteText({ class: className, ...props }: RbPartProps<HTMLQuoteElement> & { cite?: string }) {
	return <blockquote {...props} class={cx('rb-quotes__text', className)} />;
}

/** Who said it, with what they do and a portrait. */
export function RbQuoteSource({
	media,
	role,
	children,
}: {
	media?: JsxRenderable;
	role?: JsxRenderable;
	children: JsxRenderable;
}) {
	return (
		<figcaption class="rb-quotes__source">
			{media}
			<div>
				<div>{children}</div>
				{role ? <div class="rb-quotes__role">{role}</div> : null}
			</div>
		</figcaption>
	);
}
