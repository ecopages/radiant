import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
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
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbQuotesComposedProps = {
	/** `RbQuotesIntro` and `RbQuotesItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbQuotesIntro` included. Default: `start`. */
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
 * @cssclass rb-quotes--center - Centered text.
 * @cssclass rb-quotes__inner - Heading and quotes.
 * @cssclass rb-quotes__items - Grid of quotes.
 * @cssclass rb-quotes__item - Quote and its source (`<figure>`). Set large when it is the only one.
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
		<section {...props} class={cx('rb-quotes', align === 'center' && 'rb-quotes--center', className)}>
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
								<RbQuoteSource>
									<RbQuoteMedia>{quote.media}</RbQuoteMedia>
									<RbQuotePerson>
										<RbQuoteName>{quote.source}</RbQuoteName>
										{quote.role ? <RbQuoteRole>{quote.role}</RbQuoteRole> : null}
									</RbQuotePerson>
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
export function RbQuotesIntro(props: RbIntroPartProps) {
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

/** Who said it (`<figcaption>`): an `RbQuoteMedia` and an `RbQuotePerson`. */
export function RbQuoteSource({ class: className, ...props }: RbPartProps) {
	return <figcaption {...props} class={cx('rb-quotes__source', className)} />;
}

/** A portrait, such as an avatar. It adds no element of its own, so set native props on what you put in it. */
export function RbQuoteMedia({ children }: { children?: JsxRenderable }) {
	return <>{children}</>;
}

/** The name and the role, one under the other. */
export function RbQuotePerson(props: RbPartProps<HTMLDivElement>) {
	return <div {...props} />;
}

export function RbQuoteName(props: RbPartProps<HTMLDivElement>) {
	return <div {...props} />;
}

/** What they do, or where they said it. */
export function RbQuoteRole({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-quotes__role', className)} />;
}
