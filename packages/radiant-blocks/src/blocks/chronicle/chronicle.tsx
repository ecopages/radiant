import type { JsxRenderable } from '@ecopages/jsx';
import { RuiChip } from '@ecopages/radiant-ui/chip';
import { cx } from '@ecopages/radiant-ui/cx';
import {
	RuiTimeline,
	RuiTimelineContent,
	RuiTimelineItem,
	RuiTimelineTime,
	RuiTimelineTitle,
} from '@ecopages/radiant-ui/timeline';
import type { RbIntroProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbDate = {
	/** The date in a form a machine reads, such as `2026-03`. */
	value: string;
	/** The date as it should read. */
	label: JsxRenderable;
};

export type RbChronicleEntry = {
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

export type RbChronicleProps = RbRootProps &
	Partial<Omit<RbIntroProps, 'align'>> & {
		/** In the order they appear. Without any, the block renders nothing. */
		entries: RbChronicleEntry[];
		/** Level of the entry titles. Default: `h3`. */
		entryTitleAs?: RbTitleLevel;
	};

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
	entries,
	entryTitleAs = 'h3',
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbChronicleProps) {
	if (entries.length === 0) return null;
	return (
		<section {...props} class={cx('rb-chronicle', className)}>
			<div class="rb-chronicle__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />
				<RuiTimeline>
					{entries.map((entry) => (
						<Entry {...entry} titleAs={entryTitleAs} />
					))}
				</RuiTimeline>
			</div>
		</section>
	);
}

function Entry({
	date,
	until,
	title,
	titleAs,
	body,
	fold,
	media,
	labels = [],
}: RbChronicleEntry & { titleAs: RbTitleLevel }) {
	return (
		<RuiTimelineItem>
			<div class="rb-chronicle__date">
				<RuiTimelineTime dateTime={date.value}>{date.label}</RuiTimelineTime>
				{until ? (
					<>
						{' – '}
						<RuiTimelineTime dateTime={until.value}>{until.label}</RuiTimelineTime>
					</>
				) : null}
			</div>
			{title ? <RuiTimelineTitle as={titleAs}>{title}</RuiTimelineTitle> : null}
			{body ? <RuiTimelineContent>{fold ? <Fold label={fold}>{body}</Fold> : body}</RuiTimelineContent> : null}
			{media ? <div class="rb-chronicle__media">{media}</div> : null}
			{labels.length > 0 ? (
				<ul class="rb-chronicle__labels" role="list">
					{labels.map((label) => (
						<li>
							<RuiChip variant="muted">{label}</RuiChip>
						</li>
					))}
				</ul>
			) : null}
		</RuiTimelineItem>
	);
}

function Fold({ label, children }: { label: JsxRenderable; children?: JsxRenderable }) {
	return (
		<details class="rb-chronicle__fold">
			<summary>{label}</summary>
			{children}
		</details>
	);
}
