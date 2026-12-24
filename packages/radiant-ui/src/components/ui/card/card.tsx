import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { Intrinsic, type IntrinsicTag } from '@/lib/intrinsic';
import { RuiHeadline, type RuiHeadlineAs, type RuiHeadlineProps } from '../headline/headline';

export type RuiCardVariant = 'outlined' | 'filled' | 'elevated';
export type RuiCardAs = Extract<IntrinsicTag, 'div' | 'article' | 'section' | 'aside' | 'li'>;

export type RuiCardProps<Tag extends RuiCardAs = 'div'> = JsxElementProps<HTMLElementTagNameMap[Tag]> & {
	/** Root element. Default: `div`. Use `article` for content that stands alone and `li` inside a list. */
	as?: Tag;
	/** How the card separates from the page. Default: `outlined`. */
	variant?: RuiCardVariant;
	/** Makes the whole card a target for the link in its title. Default: `false`. */
	interactive?: boolean;
};

/**
 * Surface that groups one subject: media, a header, content and a footer, in any order and each optional.
 *
 * @remarks
 * `interactive` stretches the link inside `RuiCardTitle` over the card, so the card keeps one link with a short name
 * instead of wrapping everything in an anchor. Buttons and links elsewhere in the card stay above it and work alone.
 *
 * @cssclass rui-card - Card root.
 * @cssclass rui-card--outlined - Border on the page surface.
 * @cssclass rui-card--filled - Tinted surface with no visible border.
 * @cssclass rui-card--elevated - Raised surface with a shadow.
 * @cssclass rui-card--interactive - The title's link covers the card.
 *
 * @cssprop --rui-card-surface - Card background. Default: `--surface`.
 * @cssprop --rui-card-border - Border color. Default: `--border`.
 * @cssprop --rui-card-radius - Corner radius. Default: `--radius-container`.
 * @cssprop --rui-card-padding - Space between the edge and the content. Default: `--space-inset`.
 * @cssprop --rui-card-gap - Space between the parts. Default: `--space-stack`.
 */
export function RuiCard<Tag extends RuiCardAs = 'div'>(props: RuiCardProps<Tag>) {
	const {
		as = 'div',
		variant = 'outlined',
		interactive = false,
		class: className,
		children,
		...host
	} = props as RuiCardProps<RuiCardAs>;

	return (
		<Intrinsic
			as={as}
			{...host}
			class={cx('rui-card', `rui-card--${variant}`, interactive && 'rui-card--interactive', className)}
		>
			{children}
		</Intrinsic>
	);
}

export type RuiCardPartProps = JsxElementProps<HTMLDivElement>;

/**
 * Picture, video or illustration that runs to the card's edges.
 *
 * @cssclass rui-card__media - Media region; a direct `img`, `picture` or `video` fills its width.
 */
export function RuiCardMedia({ children, class: className, ...props }: RuiCardPartProps) {
	return (
		<div {...props} class={cx('rui-card__media', className)}>
			{children}
		</div>
	);
}

/**
 * Title and description, with `RuiCardActions` at the end of the row when present.
 *
 * @cssclass rui-card__header - Header region.
 */
export function RuiCardHeader({ children, class: className, ...props }: RuiCardPartProps) {
	return (
		<div {...props} class={cx('rui-card__header', className)}>
			{children}
		</div>
	);
}

export type RuiCardTitleProps<Tag extends RuiHeadlineAs = 'h3'> = Omit<RuiHeadlineProps<Tag>, 'size'>;

/**
 * The card's heading. Pick the level that follows the heading above the card with `as`. Default: `h3`.
 *
 * @cssclass rui-card__title - Card heading.
 */
export function RuiCardTitle<Tag extends RuiHeadlineAs = 'h3'>(props: RuiCardTitleProps<Tag>) {
	const { as = 'h3', class: className, children, ...host } = props as RuiCardTitleProps<RuiHeadlineAs>;

	return (
		<RuiHeadline as={as} size={false} class={cx('rui-card__title', className)} {...host}>
			{children}
		</RuiHeadline>
	);
}

/**
 * Supporting text under the title.
 *
 * @cssclass rui-card__description - Supporting text.
 */
export function RuiCardDescription({ children, class: className, ...props }: JsxElementProps<HTMLParagraphElement>) {
	return (
		<p {...props} class={cx('rui-card__description', className)}>
			{children}
		</p>
	);
}

/**
 * Controls at the end of the header, such as a menu button.
 *
 * @cssclass rui-card__actions - Header controls.
 */
export function RuiCardActions({ children, class: className, ...props }: RuiCardPartProps) {
	return (
		<div {...props} class={cx('rui-card__actions', className)}>
			{children}
		</div>
	);
}

/**
 * The card's body.
 *
 * @cssclass rui-card__content - Body region.
 */
export function RuiCardContent({ children, class: className, ...props }: RuiCardPartProps) {
	return (
		<div {...props} class={cx('rui-card__content', className)}>
			{children}
		</div>
	);
}

/**
 * Closing row of details or buttons. It stays at the bottom when cards in a row have different heights.
 *
 * @cssclass rui-card__footer - Footer row.
 */
export function RuiCardFooter({ children, class: className, ...props }: RuiCardPartProps) {
	return (
		<div {...props} class={cx('rui-card__footer', className)}>
			{children}
		</div>
	);
}
