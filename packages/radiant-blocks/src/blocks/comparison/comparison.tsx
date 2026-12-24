import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiIconCheck, RuiIconMinus } from '@ecopages/radiant-ui/icons';
import {
	RuiStaticTable,
	RuiStaticTableBody,
	RuiStaticTableCaption,
	RuiStaticTableCell,
	RuiStaticTableColumn,
	RuiStaticTableFrame,
	RuiStaticTableHeader,
	RuiStaticTableRow,
	RuiStaticTableRowHeader,
} from '@ecopages/radiant-ui/table/view';
import type { RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

/** One feature, and what each of the things compared has of it. */
export type RbComparisonRowData = {
	/** The feature. */
	label: JsxRenderable;
	/** One value for each column, in their order. `true` and `false` are drawn as yes and no. */
	values: (boolean | JsxRenderable)[];
};

/** Features that belong together. */
export type RbComparisonGroupData = {
	title?: JsxRenderable;
	rows: RbComparisonRowData[];
};

/** The preset: the whole block from its props. */
export type RbComparisonPresetProps = Partial<Omit<RbIntroProps, 'align'>> & {
	/** Accessible name of the table, such as `Plans compared`. */
	tableLabel: string;
	/** Header over the features, such as `Feature`. */
	featureLabel: string;
	/** The things compared. Without any, the block renders nothing. */
	columns: JsxRenderable[];
	/** The features, in groups. One group with no title is a plain list of them. */
	groups: RbComparisonGroupData[];
	/** Says a `true` value in words. */
	yesLabel: string;
	/** Says a `false` value in words. */
	noLabel: string;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbComparisonComposedProps = {
	/** `RbComparisonIntro` and `RbComparisonTable`, or anything else between them. */
	children: JsxRenderable;
	tableLabel?: never;
	featureLabel?: never;
	columns?: never;
	groups?: never;
	yesLabel?: never;
	noLabel?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbComparisonProps = RbRootProps & (RbComparisonPresetProps | RbComparisonComposedProps);

/**
 * Things side by side, feature by feature. A native table, so it needs no script, with the features as row headers and
 * the things compared as column headers, which stay in view while the page scrolls. In a narrow place each feature
 * takes its own line above its values.
 *
 * @cssclass rb-comparison - Root (`<section>`).
 * @cssclass rb-comparison__inner - Heading and table.
 * @cssclass rb-comparison__intro - Title and the words around it (`RuiHeading`).
 * @cssclass rb-comparison__frame - Border around the table (`RuiStaticTableFrame`).
 * @cssclass rb-comparison__table - The table (`RuiStaticTable`).
 * @cssclass rb-comparison__head - Column headers.
 * @cssclass rb-comparison__feature - Header over the features.
 * @cssclass rb-comparison__column - Name of one thing compared.
 * @cssclass rb-comparison__group - Features that belong together.
 * @cssclass rb-comparison__group-title - Name of a group.
 * @cssclass rb-comparison__row - One feature.
 * @cssclass rb-comparison__name - Name of a feature.
 * @cssclass rb-comparison__cell - One value.
 * @cssclass rb-comparison__mark - A yes or a no.
 * @cssclass rb-comparison__hidden - Words that are read and not drawn.
 *
 * @cssprop --rb-comparison-name - Width of the features, in columns of values. Default: `2`.
 * @cssprop --rb-comparison-offset - Where the column headers stop, such as the height of a sticky site header. Default: `0px`.
 */
export function RbComparison({
	children,
	tableLabel,
	featureLabel,
	columns,
	groups,
	yesLabel,
	noLabel,
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbComparisonProps) {
	if (!children && !(columns?.length && groups?.some(({ rows }) => rows.length))) return null;
	return (
		<section {...props} class={cx('rb-comparison', className)}>
			<div class="rb-comparison__inner">
				{children ?? [
					<RbComparisonIntro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />,
					<RbComparisonTable label={tableLabel!}>
						<RbComparisonHead featureLabel={featureLabel!}>
							{columns!.map((column) => (
								<RbComparisonColumn>{column}</RbComparisonColumn>
							))}
						</RbComparisonHead>
						{groups!.map(({ title: groupTitle, rows }) =>
							rows.length ? (
								<RbComparisonGroup title={groupTitle}>
									{rows.map(({ label, values }) => (
										<RbComparisonRow label={label}>
											{columns!.map((_, index) => (
												<PresetCell
													value={values[index]}
													yesLabel={yesLabel!}
													noLabel={noLabel!}
												/>
											))}
										</RbComparisonRow>
									))}
								</RbComparisonGroup>
							) : null,
						)}
					</RbComparisonTable>,
				]}
			</div>
		</section>
	);
}

/** The heading over the table, or nothing when it has no part of one. */
export function RbComparisonIntro({ class: className, ...props }: Omit<RbIntroPartProps, 'align'>) {
	return <Intro {...props} class={cx('rb-comparison__intro', className)} />;
}

/** The table and its border. Holds an `RbComparisonHead` and then `RbComparisonGroup` parts. */
export function RbComparisonTable({
	label,
	class: className,
	children,
	...props
}: RbPartProps<HTMLTableElement> & {
	/** Accessible name of the table. */
	label: string;
}) {
	return (
		<RuiStaticTableFrame class="rb-comparison__frame">
			<RuiStaticTable {...props} class={cx('rb-comparison__table', className)}>
				<RuiStaticTableCaption class="rb-comparison__hidden">{label}</RuiStaticTableCaption>
				{children}
			</RuiStaticTable>
		</RuiStaticTableFrame>
	);
}

/** The column headers: the one over the features, then an `RbComparisonColumn` for each thing compared. */
export function RbComparisonHead({
	featureLabel,
	class: className,
	children,
	...props
}: RbPartProps & {
	/** Header over the features. */
	featureLabel: string;
}) {
	return (
		<RuiStaticTableHeader {...props} class={cx('rb-comparison__head', className)}>
			<RuiStaticTableColumn class="rb-comparison__feature">{featureLabel}</RuiStaticTableColumn>
			{children}
		</RuiStaticTableHeader>
	);
}

/** The name of one thing compared. */
export function RbComparisonColumn({ class: className, ...props }: RbPartProps<HTMLTableCellElement>) {
	return <RuiStaticTableColumn {...props} class={cx('rb-comparison__column', className)} />;
}

/** Features that belong together, under a title when they have one. Holds `RbComparisonRow` parts. */
export function RbComparisonGroup({
	title,
	class: className,
	children,
	...props
}: RbPartProps & { title?: JsxRenderable }) {
	return (
		<RuiStaticTableBody {...props} class={cx('rb-comparison__group', className)}>
			{title ? (
				<RuiStaticTableRow>
					<RuiStaticTableRowHeader scope="rowgroup" class="rb-comparison__group-title">
						{title}
					</RuiStaticTableRowHeader>
				</RuiStaticTableRow>
			) : null}
			{children}
		</RuiStaticTableBody>
	);
}

/** One feature. Holds one `RbComparisonCell` for each column. */
export function RbComparisonRow({
	label,
	class: className,
	children,
	...props
}: RbPartProps<HTMLTableRowElement> & {
	/** The feature. */
	label: JsxRenderable;
}) {
	return (
		<RuiStaticTableRow {...props} class={cx('rb-comparison__row', className)}>
			<RuiStaticTableRowHeader class="rb-comparison__name">{label}</RuiStaticTableRowHeader>
			{children}
		</RuiStaticTableRow>
	);
}

/** What one thing has of a feature: words, or an `RbComparisonMark`. */
export function RbComparisonCell({ class: className, ...props }: RbPartProps<HTMLTableCellElement>) {
	return <RuiStaticTableCell {...props} class={cx('rb-comparison__cell', className)} />;
}

/** A yes or a no: a glyph to see, and the same said in words. */
export function RbComparisonMark({
	included,
	label,
	class: className,
	...props
}: RbPartProps<HTMLSpanElement> & {
	included: boolean;
	/** The yes or no in words. */
	label: string;
}) {
	return (
		<span {...props} class={cx('rb-comparison__mark', !included && 'rb-comparison__mark--no', className)}>
			{included ? <RuiIconCheck size="md" /> : <RuiIconMinus size="md" />}
			<span class="rb-comparison__hidden">{label}</span>
		</span>
	);
}

function PresetCell({ value, yesLabel, noLabel }: { value: unknown; yesLabel: string; noLabel: string }) {
	return (
		<RbComparisonCell>
			{typeof value === 'boolean' ? (
				<RbComparisonMark included={value} label={value ? yesLabel : noLabel} />
			) : (
				(value as JsxRenderable)
			)}
		</RbComparisonCell>
	);
}
