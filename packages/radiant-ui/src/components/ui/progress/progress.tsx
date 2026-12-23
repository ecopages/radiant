import type { JsxElementProps } from '@ecopages/jsx';
import { withDefaultAriaLabel } from '@/lib/aria';
import { cx } from '@/lib/cx';

export type RuiProgressShape = 'linear' | 'circular';
export type RuiProgressSize = 'sm' | 'md' | 'lg';

export type RuiProgressProps = Omit<JsxElementProps<HTMLDivElement>, 'children'> & {
	/** How much is done, from `0` to `max`. Omit it while the amount is unknown. */
	value?: number | null;
	/** The value that means done. Default: `100`. */
	max?: number;
	/** Text saying what is in progress; the accessible name. */
	label?: string;
	/** What a screen reader says instead of a percentage, such as `3 of 8 files`. */
	valueText?: string;
	shape?: RuiProgressShape;
	size?: RuiProgressSize;
};

/**
 * How far a task has come, as a bar or a ring.
 *
 * @remarks
 * Without a `value` it is indeterminate: it has no `aria-valuenow`, and it moves, or stands still at half strength under
 * `prefers-reduced-motion`. Use `RuiMeter` for a measurement such as disk space, which does not end.
 *
 * It has no custom element: render it again to move it.
 *
 * @cssclass rui-progress - Root (`role="progressbar"`).
 * @cssclass rui-progress--linear - Bar.
 * @cssclass rui-progress--circular - Ring.
 * @cssclass rui-progress--sm - Small.
 * @cssclass rui-progress--md - Default size.
 * @cssclass rui-progress--lg - Large.
 * @cssclass rui-progress--indeterminate - The amount is unknown.
 * @cssclass rui-progress__ring - The ring's `<svg>`.
 * @cssclass rui-progress__fill - The part that is done.
 * @cssclass rui-progress__track - The whole, in the ring.
 *
 * @cssprop --rui-progress-fill-color - The part that is done. Default: `--primary`.
 * @cssprop --rui-progress-track-color - The rest. Default: a 12% tint of `--on-background`.
 * @cssprop --rui-progress-radius - Corner radius of the bar. Default: `--radius-pill`.
 * @cssprop --rui-progress-thickness - Height of the bar or width of the ring's line.
 * @cssprop --rui-progress-size - Diameter of the ring.
 */
export function RuiProgress({
	value,
	max = 100,
	label,
	valueText,
	shape = 'linear',
	size = 'md',
	aria,
	class: className,
	...props
}: RuiProgressProps) {
	const known = value !== undefined && value !== null;
	const current = known ? Math.min(max, Math.max(0, value)) : undefined;
	const fill = current === undefined ? undefined : { '--rui-progress-value': `${current / max}` };

	return (
		<div
			{...props}
			role="progressbar"
			aria={withDefaultAriaLabel(aria, label)}
			aria-valuemin={0}
			aria-valuemax={max}
			aria-valuenow={current}
			aria-valuetext={valueText}
			class={cx(
				'rui-progress',
				`rui-progress--${shape}`,
				`rui-progress--${size}`,
				!known && 'rui-progress--indeterminate',
				className,
			)}
		>
			{shape === 'linear' ? (
				<div class="rui-progress__fill" style={fill} />
			) : (
				<svg class="rui-progress__ring" aria-hidden="true">
					<circle class="rui-progress__track" cx="50%" cy="50%" />
					<circle class="rui-progress__fill" cx="50%" cy="50%" pathLength="1" style={fill} />
				</svg>
			)}
		</div>
	);
}
