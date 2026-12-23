import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbLink, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Link } from '../../lib/link';

export type RbProfileProps = RbRootProps &
	RbIntroProps & {
		/** Portrait. */
		media?: JsxRenderable;
		/** More about the person, usually an `RbProse`. */
		children?: JsxRenderable;
		/** Where else to find them. */
		links?: RbLink[];
	};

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
				{media ? <div class="rb-profile__media">{media}</div> : null}
				<div class="rb-profile__content">
					<Intro
						size="md"
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>
					{children}
					{links.length > 0 ? (
						<ul class="rb-profile__links" role="list">
							{links.map((link) => (
								<li>
									<Link {...link} />
								</li>
							))}
						</ul>
					) : null}
				</div>
			</div>
		</section>
	);
}
