import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbHeroLayout = 'stacked' | 'split';

/** The preset: the whole block from its props. */
export type RbHeroPresetProps = RbIntroProps & {
	/** Links or buttons, the most important one first. */
	actions?: JsxRenderable;
	/** A line under the actions, such as "No account needed". */
	note?: JsxRenderable;
	/** A picture, a video or a demo. */
	media?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbHeroComposedProps = {
	/** `RbHeroContent` and `RbHeroMedia`. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbHeroIntro` included. Default: `start`. */
	align?: RbAlign;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	actions?: never;
	note?: never;
	media?: never;
};

export type RbHeroProps = RbRootProps &
	(RbHeroPresetProps | RbHeroComposedProps) & {
		/** Where the media goes: under the text, or beside it once the block is wide enough. Default: `stacked`. */
		layout?: RbHeroLayout;
	};

/**
 * The opening of a page: what it is about, and what to do next.
 *
 * @cssclass rb-hero - Root (`<section>`).
 * @cssclass rb-hero--split - Media beside the text from 48rem.
 * @cssclass rb-hero--center - Centered text and actions.
 * @cssclass rb-hero__inner - Row or column of text and media.
 * @cssclass rb-hero__content - Text, actions and note.
 * @cssclass rb-hero__actions - Row of actions, which wraps.
 * @cssclass rb-hero__note - Line under the actions.
 * @cssclass rb-hero__media - Media.
 *
 * @cssprop --rb-hero-gap - Space between text and media. Default: `--space-12`.
 * @cssprop --rb-hero-title-size - Size of the title. Default: grows with the block, from `2.25rem` to `4rem`.
 * @cssprop --rb-hero-measure - Widest text. Default: `44rem`.
 * @cssprop --rb-hero-media-radius - Corner radius of the media. Default: `--radius-container`.
 */
export function RbHero({
	children,
	title,
	titleAs,
	eyebrow,
	description,
	actions,
	note,
	media,
	layout = 'stacked',
	align = 'start',
	class: className,
	...props
}: RbHeroProps) {
	return (
		<section
			{...props}
			class={cx(
				'rb-hero',
				layout === 'split' && 'rb-hero--split',
				align === 'center' && 'rb-hero--center',
				className,
			)}
		>
			<div class="rb-hero__inner">
				{children ?? [
					<RbHeroContent>
						<RbHeroIntro
							title={title}
							titleAs={titleAs}
							eyebrow={eyebrow}
							description={description}
							align={align}
						/>
						{actions ? <RbHeroActions>{actions}</RbHeroActions> : null}
						{note ? <RbHeroNote>{note}</RbHeroNote> : null}
					</RbHeroContent>,
					media ? <RbHeroMedia>{media}</RbHeroMedia> : null,
				]}
			</div>
		</section>
	);
}

/** The column of text and actions. */
export function RbHeroContent({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-hero__content', className)} />;
}

/** The title of the page, with the words around it. */
export function RbHeroIntro({ titleAs = 'h1', ...props }: RbIntroPartProps) {
	return <Intro size="xl" titleAs={titleAs} {...props} />;
}

/** A row of links or buttons, which wraps. */
export function RbHeroActions({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-hero__actions', className)} />;
}

/** A line under the actions. */
export function RbHeroNote({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-hero__note', className)} />;
}

/** A picture, a video or a demo. */
export function RbHeroMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-hero__media', className)} />;
}
