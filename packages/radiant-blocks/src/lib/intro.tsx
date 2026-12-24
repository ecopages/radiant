import {
	RuiHeading,
	RuiHeadingDescription,
	RuiHeadingEyebrow,
	RuiHeadingTitle,
	type RuiHeadingSize,
} from '@ecopages/radiant-ui/heading';
import type { RbIntroPartProps } from './block-props';

export type IntroProps = RbIntroPartProps & { size?: RuiHeadingSize };

/** The heading a block opens with, or nothing when it has no part of one. */
export function Intro({
	title,
	titleAs = 'h2',
	titleId,
	eyebrow,
	description,
	align = 'start',
	size = 'lg',
	...props
}: IntroProps) {
	if (!title && !eyebrow && !description) return null;
	return (
		<RuiHeading {...props} size={size} align={align}>
			{eyebrow ? <RuiHeadingEyebrow>{eyebrow}</RuiHeadingEyebrow> : null}
			{title ? (
				<RuiHeadingTitle as={titleAs} id={titleId}>
					{title}
				</RuiHeadingTitle>
			) : null}
			{description ? <RuiHeadingDescription>{description}</RuiHeadingDescription> : null}
		</RuiHeading>
	);
}
