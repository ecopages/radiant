import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

/** The preset: the whole block from its props. */
export type RbArticlePresetProps = Omit<RbIntroProps, 'align'> & {
	/** Date, author, price or place, already written the way they should read. */
	details?: JsxRenderable[];
	/** A picture or a video, between the heading and the body. */
	media?: JsxRenderable;
	/** Body, usually an `RbProse`. */
	children?: JsxRenderable;
	/** After the body, such as a link to buy or to book. */
	action?: JsxRenderable;
};

/** The composed form: the parts, written out. It is the form without a `title`. */
export type RbArticleComposedProps = {
	/** `RbArticleHeader`, `RbArticleMedia`, `RbArticleBody` and `RbArticleAction`, or anything else between them. */
	children: JsxRenderable;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	details?: never;
	media?: never;
	action?: never;
};

export type RbArticleProps = RbRootProps & (RbArticlePresetProps | RbArticleComposedProps);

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
	titleAs,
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
				{title === undefined
					? children
					: [
							<RbArticleHeader>
								<RbArticleIntro
									title={title}
									titleAs={titleAs}
									eyebrow={eyebrow}
									description={description}
								/>
								{details.length > 0 ? (
									<RbArticleDetails>
										{details.map((detail) => (
											<RbArticleDetail>{detail}</RbArticleDetail>
										))}
									</RbArticleDetails>
								) : null}
							</RbArticleHeader>,
							media ? <RbArticleMedia>{media}</RbArticleMedia> : null,
							children ? <RbArticleBody>{children}</RbArticleBody> : null,
							action ? <RbArticleAction>{action}</RbArticleAction> : null,
						]}
			</div>
		</article>
	);
}

/** Heading and details. */
export function RbArticleHeader({ class: className, ...props }: RbPartProps) {
	return <header {...props} class={cx('rb-article__header', className)} />;
}

/** The title of the page, with the words around it. */
export function RbArticleIntro({ titleAs = 'h1', ...props }: Partial<Omit<RbIntroProps, 'align'>>) {
	return <Intro size="xl" titleAs={titleAs} {...props} />;
}

/** A list of details. Holds `RbArticleDetail` parts. */
export function RbArticleDetails({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-article__details', className)} role="list" />;
}

export function RbArticleDetail(props: RbPartProps<HTMLLIElement>) {
	return <li {...props} />;
}

/** A picture or a video. */
export function RbArticleMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-article__media', className)} />;
}

export function RbArticleBody({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-article__body', className)} />;
}

/** What follows the body, such as a link to buy or to book. */
export function RbArticleAction({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-article__action', className)} />;
}
