import {
	RuiHeading,
	RuiHeadingDescription,
	RuiHeadingEyebrow,
	RuiHeadingTitle,
	type RuiHeadingSize,
} from '@ecopages/radiant-ui/heading';
import type { RbIntroProps } from './block-props';

export type IntroProps = Partial<RbIntroProps> & { size?: RuiHeadingSize };

/** The heading a block opens with, or nothing when it has no part of one. */
export function Intro({ title, titleAs = 'h2', eyebrow, description, align = 'start', size = 'lg' }: IntroProps) {
	if (!title && !eyebrow && !description) return null;
	return (
		<RuiHeading size={size} align={align}>
			{eyebrow ? <RuiHeadingEyebrow>{eyebrow}</RuiHeadingEyebrow> : null}
			{title ? <RuiHeadingTitle as={titleAs}>{title}</RuiHeadingTitle> : null}
			{description ? <RuiHeadingDescription>{description}</RuiHeadingDescription> : null}
		</RuiHeading>
	);
}
