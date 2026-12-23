import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroProps, RbLink, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Link } from '../../lib/link';

/** The preset: the whole block from its props. */
export type RbProfilePresetProps = RbIntroProps & {
	/** Portrait. */
	media?: JsxRenderable;
	/** More about the person, usually an `RbProse`. */
	children?: JsxRenderable;
	/** Where else to find them. */
	links?: RbLink[];
};

/** The composed form: the parts, written out. It is the form without a `title`. */
export type RbProfileComposedProps = {
	/** `RbProfileMedia` and `RbProfileContent`. */
	children: JsxRenderable;
	/** Side the parts line up on. `RbProfileIntro` takes its own. Default: `start`. */
	align?: RbAlign;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	media?: never;
	links?: never;
};

export type RbProfileProps = RbRootProps & (RbProfilePresetProps | RbProfileComposedProps);

/**
 * A person or a group: a portrait, who they are, and where to find them.
 *
 * @cssclass rb-profile - Root (`<section>`).
 * @cssclass rb-profile--center - Portrait above centered text.
 * @cssclass rb-profile__inner - Portrait and text.
 * @cssclass rb-profile__media - Portrait.
 * @cssclass rb-profile__content - Text and links.
 * @cssclass rb-profile__links - List of links.
 *
 * @cssprop --rb-profile-portrait - Width of the portrait. Default: `10rem`.
 * @cssprop --rb-profile-radius - Its corner radius. Default: `50%`.
 */
export function RbProfile({
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	media,
	children,
	links = [],
	class: className,
	...props
}: RbProfileProps) {
	return (
		<section {...props} class={cx('rb-profile', align === 'center' && 'rb-profile--center', className)}>
			<div class="rb-profile__inner">
				{title === undefined
					? children
					: [
							media ? <RbProfileMedia>{media}</RbProfileMedia> : null,
							<RbProfileContent>
								<RbProfileIntro
									title={title}
									titleAs={titleAs}
									eyebrow={eyebrow}
									description={description}
									align={align}
								/>
								{children}
								{links.length > 0 ? (
									<RbProfileLinks>
										{links.map((link) => (
											<RbProfileLink {...link} />
										))}
									</RbProfileLinks>
								) : null}
							</RbProfileContent>,
						]}
			</div>
		</section>
	);
}

/** A portrait. */
export function RbProfileMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-profile__media', className)} />;
}

/** The column of text and links. */
export function RbProfileContent({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-profile__content', className)} />;
}

/** Name, eyebrow and description. */
export function RbProfileIntro(props: Partial<RbIntroProps>) {
	return <Intro size="md" {...props} />;
}

/** A list of links. Holds `RbProfileLink` parts. */
export function RbProfileLinks({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-profile__links', className)} role="list" />;
}

export function RbProfileLink(link: RbLink) {
	return (
		<li>
			<Link {...link} />
		</li>
	);
}
