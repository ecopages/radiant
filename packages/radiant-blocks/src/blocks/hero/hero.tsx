import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbHeroLayout = 'stacked' | 'split';

export type RbHeroProps = RbRootProps &
	RbIntroProps & {
		/** Links or buttons, the most important one first. */
		actions?: JsxRenderable;
		/** A line under the actions, such as "No account needed". */
		note?: JsxRenderable;
		/** A picture, a video or a demo. */
		media?: JsxRenderable;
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
	title,
	titleAs = 'h1',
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
				<div class="rb-hero__content">
					<Intro
						size="xl"
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>
					{actions ? <div class="rb-hero__actions">{actions}</div> : null}
					{note ? <p class="rb-hero__note">{note}</p> : null}
				</div>
				{media ? <div class="rb-hero__media">{media}</div> : null}
			</div>
		</section>
	);
}
