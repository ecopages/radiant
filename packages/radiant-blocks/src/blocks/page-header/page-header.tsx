import type { JsxRenderable } from '@ecopages/jsx';
import {
	RuiBreadcrumbItem,
	RuiBreadcrumbLink,
	RuiBreadcrumbList,
	RuiBreadcrumbNav,
	RuiBreadcrumbPage,
	RuiBreadcrumbSeparator,
} from '@ecopages/radiant-ui/breadcrumb/view';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

/** One step of the trail to the page. */
export type RbPageHeaderCrumbData = {
	label: JsxRenderable;
	/** Where the step leads. The last step is the page itself, so its address is not used. */
	href?: string;
};

/** The trail and its name, or neither. */
export type RbPageHeaderTrailProps =
	| {
			/** The way to the page, from the top. The last entry is the page the reader is on. */
			trail: RbPageHeaderCrumbData[];
			/** Accessible name of the trail, such as `Breadcrumb` or `You are here`. */
			trailLabel: string;
	  }
	| { trail?: never; trailLabel?: never };

/** The preset: the whole block from its props. */
export type RbPageHeaderPresetProps = RbIntroProps &
	RbPageHeaderTrailProps & {
		/** Facts about the page, such as when it changed and how long it takes to read. */
		details?: JsxRenderable[];
		/** Links or buttons that act on the page, the most important one first. */
		actions?: JsxRenderable;
		children?: never;
	};

/** The composed form: the parts, written out. */
export type RbPageHeaderComposedProps = {
	/** `RbPageHeaderTrail`, `RbPageHeaderIntro`, `RbPageHeaderActions` and `RbPageHeaderDetails`, or anything else. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbPageHeaderIntro` included. Default: `start`. */
	align?: RbAlign;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	trail?: never;
	trailLabel?: never;
	details?: never;
	actions?: never;
};

export type RbPageHeaderProps = RbRootProps & (RbPageHeaderPresetProps | RbPageHeaderComposedProps);

/**
 * The top of a page inside a site: the way back up, the title, facts about it and what can be done with it.
 *
 * @cssclass rb-page-header - Root (`<section>`).
 * @cssclass rb-page-header--center - Centered trail, text and actions.
 * @cssclass rb-page-header__inner - Row of the parts, which wraps.
 * @cssclass rb-page-header__trail - The trail (`RuiBreadcrumbNav`).
 * @cssclass rb-page-header__intro - Title and the words around it (`RuiHeading`).
 * @cssclass rb-page-header__actions - Row of actions, beside the title where there is room.
 * @cssclass rb-page-header__details - Facts about the page.
 *
 * @cssprop --rb-page-header-measure - Widest title and text. Default: `48rem`.
 */
export function RbPageHeader({
	children,
	title,
	titleAs,
	eyebrow,
	description,
	trail,
	trailLabel,
	details,
	actions,
	align = 'start',
	class: className,
	...props
}: RbPageHeaderProps) {
	return (
		<section {...props} class={cx('rb-page-header', align === 'center' && 'rb-page-header--center', className)}>
			<div class="rb-page-header__inner">
				{children ?? [
					trail?.length ? (
						<RbPageHeaderTrail label={trailLabel}>
							<PresetCrumbs trail={trail} />
						</RbPageHeaderTrail>
					) : null,
					<RbPageHeaderIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					actions ? <RbPageHeaderActions>{actions}</RbPageHeaderActions> : null,
					details?.length ? (
						<RbPageHeaderDetails>
							{details.map((detail) => (
								<RbPageHeaderDetail>{detail}</RbPageHeaderDetail>
							))}
						</RbPageHeaderDetails>
					) : null,
				]}
			</div>
		</section>
	);
}

/**
 * The trail to the page, a named `RuiBreadcrumbNav` with its list. Holds `RuiBreadcrumbItem` and
 * `RuiBreadcrumbSeparator` parts, and the last item a `RuiBreadcrumbPage`, all from
 * `@ecopages/radiant-ui/breadcrumb/view`.
 */
export function RbPageHeaderTrail({
	label,
	separator,
	class: className,
	children,
	...props
}: RbPartProps & {
	/** Accessible name of the trail. */
	label: string;
	/** Glyph between the steps. Default: `/`. */
	separator?: string;
}) {
	return (
		<RuiBreadcrumbNav {...props} label={label} separator={separator} class={cx('rb-page-header__trail', className)}>
			<RuiBreadcrumbList>{children}</RuiBreadcrumbList>
		</RuiBreadcrumbNav>
	);
}

/** The title of the page, an `h1` unless told otherwise, with the words around it. */
export function RbPageHeaderIntro({ titleAs = 'h1', class: className, ...props }: RbIntroPartProps) {
	return <Intro titleAs={titleAs} {...props} class={cx('rb-page-header__intro', className)} />;
}

/** A row of links or buttons, which wraps. */
export function RbPageHeaderActions({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-page-header__actions', className)} />;
}

/** Facts about the page. Holds `RbPageHeaderDetail` parts. */
export function RbPageHeaderDetails({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-page-header__details', className)} role="list" />;
}

export function RbPageHeaderDetail(props: RbPartProps<HTMLLIElement>) {
	return <li {...props} />;
}

function PresetCrumbs({ trail }: { trail: RbPageHeaderCrumbData[] }) {
	return trail.flatMap(({ label, href }, index) => {
		const last = index === trail.length - 1;
		return [
			index > 0 ? <RuiBreadcrumbSeparator /> : null,
			<RuiBreadcrumbItem>
				{last || href === undefined ? (
					last ? (
						<RuiBreadcrumbPage>{label}</RuiBreadcrumbPage>
					) : (
						<span>{label}</span>
					)
				) : (
					<RuiBreadcrumbLink href={href}>{label}</RuiBreadcrumbLink>
				)}
			</RuiBreadcrumbItem>,
		];
	});
}
