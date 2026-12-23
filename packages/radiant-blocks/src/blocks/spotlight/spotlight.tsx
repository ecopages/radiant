import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

/** The preset: the whole block from its props. */
export type RbSpotlightPresetProps = Omit<RbIntroProps, 'align'> & {
	/** Picture of it. */
	media: JsxRenderable;
	/** Date, price or place, already written the way they should read. */
	details?: JsxRenderable[];
	/** More about it, usually an `RbProse` or an `RbFacts`. */
	children?: JsxRenderable;
	/** A few words someone said about it. */
	quote?: { text: JsxRenderable; source: JsxRenderable };
	/** Links or buttons, such as one per shop. */
	actions?: JsxRenderable;
};

/** The composed form: the parts, written out. It is the form without a `title`. */
export type RbSpotlightComposedProps = {
	/** `RbSpotlightMedia` and `RbSpotlightContent`. */
	children: JsxRenderable;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	media?: never;
	details?: never;
	quote?: never;
	actions?: never;
};

export type RbSpotlightProps = RbRootProps &
	(RbSpotlightPresetProps | RbSpotlightComposedProps) & {
		/** Side the picture is on, once there is room beside it. Default: `start`. */
		mediaSide?: 'start' | 'end';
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
				{title === undefined
					? children
					: [
							<RbSpotlightMedia>{media}</RbSpotlightMedia>,
							<RbSpotlightContent>
								<RbSpotlightIntro
									title={title}
									titleAs={titleAs}
									eyebrow={eyebrow}
									description={description}
								/>
								{details.length > 0 ? (
									<RbSpotlightDetails>
										{details.map((detail) => (
											<RbSpotlightDetail>{detail}</RbSpotlightDetail>
										))}
									</RbSpotlightDetails>
								) : null}
								{children}
								{quote ? <RbSpotlightQuote source={quote.source}>{quote.text}</RbSpotlightQuote> : null}
								{actions ? <RbSpotlightActions>{actions}</RbSpotlightActions> : null}
							</RbSpotlightContent>,
						]}
			</div>
		</section>
	);
}

/** The picture. */
export function RbSpotlightMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-spotlight__media', className)} />;
}

/** The column of text. */
export function RbSpotlightContent({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-spotlight__content', className)} />;
}

/** Title, eyebrow and description. */
export function RbSpotlightIntro(props: Partial<Omit<RbIntroProps, 'align'>>) {
	return <Intro {...props} />;
}

/** A list of details. Holds `RbSpotlightDetail` parts. */
export function RbSpotlightDetails({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-spotlight__details', className)} role="list" />;
}

export function RbSpotlightDetail(props: RbPartProps<HTMLLIElement>) {
	return <li {...props} />;
}

/** A few words someone said about it, and who. */
export function RbSpotlightQuote({ source, children }: { source: JsxRenderable; children: JsxRenderable }) {
	return (
		<figure class="rb-spotlight__quote">
			<blockquote>{children}</blockquote>
			<figcaption>{source}</figcaption>
		</figure>
	);
}

/** A row of links or buttons, which wraps. */
export function RbSpotlightActions({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-spotlight__actions', className)} />;
}
