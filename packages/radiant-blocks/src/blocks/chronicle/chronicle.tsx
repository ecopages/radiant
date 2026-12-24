import type { JsxRenderable } from '@ecopages/jsx';
import { RuiChip } from '@ecopages/radiant-ui/chip';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiDetails, RuiDetailsPanel, RuiDetailsSummary } from '@ecopages/radiant-ui/details';
import {
	RuiTimeline,
	RuiTimelineContent,
	RuiTimelineItem,
	RuiTimelineTime,
	RuiTimelineTitle,
} from '@ecopages/radiant-ui/timeline';
import type { RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbDate = {
	/** The date in a form a machine reads, such as `2026-03`. */
	value: string;
	/** The date as it should read. */
	label: JsxRenderable;
};

export type RbChronicleEntryData = {
	date: RbDate;
	/** End of a span that began on `date`. */
	until?: RbDate;
	title?: JsxRenderable;
	/** Text of the entry. */
	body?: JsxRenderable;
	/** Hides the body behind these words until the reader opens it, such as "What changed". Needs no script. */
	fold?: JsxRenderable;
	media?: JsxRenderable;
	labels?: JsxRenderable[];
};

/** The preset: the whole block from its props. */
export type RbChroniclePresetProps = Partial<Omit<RbIntroProps, 'align'>> & {
	/** In the order they appear. Without any, the block renders nothing. */
	entries: RbChronicleEntryData[];
	/** Level of the entry titles. Default: `h3`. */
	entryTitleAs?: RbTitleLevel;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbChronicleComposedProps = {
	/** `RbChronicleIntro` and `RbChronicleEntries`, or anything else between them. */
	children: JsxRenderable;
	entries?: never;
	entryTitleAs?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbChronicleProps = RbRootProps & (RbChroniclePresetProps | RbChronicleComposedProps);

/**
 * Dated entries, each with its own text: a career, a changelog, or a day of short notes.
 *
 * @cssclass rb-chronicle - Root (`<section>`).
 * @cssclass rb-chronicle__inner - Heading and entries.
 * @cssclass rb-chronicle__date - Date or span of an entry.
 * @cssclass rb-chronicle__fold - Body that opens (`<details>`).
 * @cssclass rb-chronicle__media - Picture of an entry.
 * @cssclass rb-chronicle__labels - List of labels.
 *
 * @cssprop --rb-chronicle-gap - Space between the heading and the entries. Default: `--space-8`.
 * @cssprop --rb-chronicle-measure - Widest text. Default: `42rem`.
 */
export function RbChronicle({
	children,
	entries,
	entryTitleAs = 'h3',
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbChronicleProps) {
	if (!children && !entries?.length) return null;
	return (
		<section {...props} class={cx('rb-chronicle', className)}>
			<div class="rb-chronicle__inner">
				{children ?? [
					<RbChronicleIntro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />,
					<RbChronicleEntries>
						{entries!.map((entry) => (
							<PresetEntry {...entry} titleAs={entryTitleAs} />
						))}
					</RbChronicleEntries>,
				]}
			</div>
		</section>
	);
}

/** The heading over the entries, or nothing when it has no part of one. */
export function RbChronicleIntro(props: Omit<RbIntroPartProps, 'align'>) {
	return <Intro {...props} />;
}

/** The entries in order, as a timeline. Holds `RbChronicleEntry` parts. */
export function RbChronicleEntries(props: RbPartProps<HTMLOListElement> & { reversed?: boolean }) {
	return <RuiTimeline {...props} />;
}

/** One entry. */
export function RbChronicleEntry(props: RbPartProps<HTMLLIElement>) {
	return <RuiTimelineItem {...props} />;
}

/** The date of an entry, or the span from `date` to `until`. */
export function RbChronicleDate({
	date,
	until,
	class: className,
	...props
}: Omit<RbPartProps<HTMLDivElement>, 'children'> & { date: RbDate; until?: RbDate }) {
	return (
		<div {...props} class={cx('rb-chronicle__date', className)}>
			<RuiTimelineTime dateTime={date.value}>{date.label}</RuiTimelineTime>
			{until ? (
				<>
					{' – '}
					<RuiTimelineTime dateTime={until.value}>{until.label}</RuiTimelineTime>
				</>
			) : null}
		</div>
	);
}

export function RbChronicleTitle({ as = 'h3', ...props }: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel }) {
	return <RuiTimelineTitle {...props} as={as} />;
}

/** Text of an entry. */
export function RbChronicleBody(props: RbPartProps<HTMLDivElement>) {
	return <RuiTimelineContent {...props} />;
}

/** Text behind the words of `label`, which the reader opens. Goes in an `RbChronicleBody`. Needs no script. */
export function RbChronicleFold({
	label,
	class: className,
	children,
	...props
}: RbPartProps<HTMLDetailsElement> & { label: JsxRenderable; open?: boolean }) {
	return (
		<RuiDetails {...props} class={cx('rb-chronicle__fold', className)}>
			<RuiDetailsSummary>{label}</RuiDetailsSummary>
			<RuiDetailsPanel>{children}</RuiDetailsPanel>
		</RuiDetails>
	);
}

/** A picture of an entry. */
export function RbChronicleMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-chronicle__media', className)} />;
}

/** A list of labels. Holds `RbChronicleLabel` parts. */
export function RbChronicleLabels({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-chronicle__labels', className)} role="list" />;
}

export function RbChronicleLabel({ children, ...props }: RbPartProps<HTMLLIElement>) {
	return (
		<li {...props}>
			<RuiChip variant="muted">{children}</RuiChip>
		</li>
	);
}

function PresetEntry({
	date,
	until,
	title,
	titleAs,
	body,
	fold,
	media,
	labels = [],
}: RbChronicleEntryData & { titleAs: RbTitleLevel }) {
	return (
		<RbChronicleEntry>
			<RbChronicleDate date={date} until={until} />
			{title ? <RbChronicleTitle as={titleAs}>{title}</RbChronicleTitle> : null}
			{body ? (
				<RbChronicleBody>
					{fold ? <RbChronicleFold label={fold}>{body}</RbChronicleFold> : body}
				</RbChronicleBody>
			) : null}
			{media ? <RbChronicleMedia>{media}</RbChronicleMedia> : null}
			{labels.length > 0 ? (
				<RbChronicleLabels>
					{labels.map((label) => (
						<RbChronicleLabel>{label}</RbChronicleLabel>
					))}
				</RbChronicleLabels>
			) : null}
		</RbChronicleEntry>
	);
}
