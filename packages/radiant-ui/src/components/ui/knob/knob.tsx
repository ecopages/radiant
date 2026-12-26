import type { JsxCustomElementAttributes, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import type { NumericRange } from '@/lib/numeric-range';
import { createValueModel } from '@/lib/value-model';
import { createKnobRing } from './knob-geometry';
import {
	hasKnobPart,
	knobPartName,
	replaceKnobParts,
	type KnobPart,
	type RuiKnobControlProps,
	type RuiKnobLabelProps,
	type RuiKnobValueProps,
} from './knob-parts';
import { KNOB_DEFAULT_VALUE, RuiKnob as RuiKnobElement, type RuiKnobProps } from './knob.script';

export type RuiKnobViewProps = JsxCustomElementAttributes<RuiKnobElement, RuiKnobProps>;

/**
 * Rotary numeric control. Stamps the full `[data-ref]` tree under `[data-ref="root"]`.
 *
 * Children of `RuiKnobControl`, `RuiKnobLabel` and `RuiKnobValue` compose the knob instead: they are shown in the
 * order given, with anything else between them left as it is, and `showValue` and `valuePosition` no longer apply.
 * `--rui-knob-direction: row` puts them side by side.
 *
 * @example
 * ```tsx
 * <RuiKnob label="Cutoff" value={440} min={20} max={20_000} scale="log">
 *   <RuiKnobControl indicator disc />
 *   <RuiKnobLabel />
 *   <RuiKnobValue />
 * </RuiKnob>
 * ```
 *
 * @cssclass rui-knob - Root; wraps the label and knob button.
 * @cssclass rui-knob--value-below - Root with the value readout below the button.
 * @cssclass rui-knob--composed - Root of a knob built from parts.
 * @cssclass rui-knob__label - Optional visible label.
 * @cssclass rui-knob__control - Focusable `role="slider"` button (`data-ref="control"`).
 * @cssclass rui-knob__svg - SVG ring.
 * @cssclass rui-knob__track - Unfilled 300° range arc.
 * @cssclass rui-knob__progress - Filled range arc.
 * @cssclass rui-knob__value - Value readout inside or below the ring.
 * @cssclass rui-knob__disc - Optional disc (`RuiKnobControl disc`).
 * @cssclass rui-knob__indicator - Optional indicator line (`RuiKnobControl indicator`).
 */
export function RuiKnob({
	value = KNOB_DEFAULT_VALUE,
	min = 0,
	max = 100,
	step = 1,
	disabled = false,
	readOnly = false,
	label,
	name,
	size,
	strokeWidth = 14,
	showValue = true,
	valuePosition = 'center',
	valueTemplate = '{value}',
	valuePrecision,
	drag,
	scale,
	formatValue,
	origin,
	snap,
	children,
	...props
}: RuiKnobViewProps) {
	const { range } = createValueModel({ min, max, step, scale, snap });
	const resolvedValue = range.clamp(value);
	const ring = createKnobRing(resolvedValue, min, max, step, strokeWidth, valueTemplate, valuePrecision, {
		scale,
		formatValue,
		origin,
		snap,
	});
	return (
		<KnobSurface
			props={props}
			value={resolvedValue}
			min={min}
			max={max}
			step={step}
			disabled={disabled}
			readOnly={readOnly}
			label={label}
			name={name}
			size={size}
			strokeWidth={strokeWidth}
			showValue={showValue}
			valuePosition={valuePosition}
			valueTemplate={valueTemplate}
			valuePrecision={valuePrecision}
			drag={drag}
			scale={scale}
			formatValue={formatValue}
			origin={origin}
			snap={snap}
			parts={[children].flat(Infinity as 1)}
			ring={ring}
			range={range}
		/>
	);
}

type KnobSurfaceProps = {
	props: Omit<JsxCustomElementAttributes<RuiKnobElement, RuiKnobProps>, keyof RuiKnobProps>;
	value: number;
	min: number;
	max: number;
	step: number;
	disabled: boolean;
	readOnly: boolean;
	label: string | undefined;
	name: string | undefined;
	size: number | undefined;
	strokeWidth: number;
	showValue: boolean;
	valuePosition: RuiKnobProps['valuePosition'];
	valueTemplate: string;
	valuePrecision: number | undefined;
	ring: ReturnType<typeof createKnobRing>;
	range: NumericRange;
	drag: RuiKnobProps['drag'];
	scale: RuiKnobProps['scale'];
	formatValue: RuiKnobProps['formatValue'];
	origin: number | undefined;
	snap: RuiKnobProps['snap'];
	parts: unknown[];
};

function KnobSurface({ props, ring, range, ...knob }: KnobSurfaceProps) {
	return (
		<RuiKnobElement
			{...props}
			value={knob.value}
			min={knob.min}
			max={knob.max}
			step={knob.step}
			disabled={knob.disabled}
			prop:readOnly={knob.readOnly}
			label={knob.label}
			name={knob.name}
			size={knob.size}
			strokeWidth={knob.strokeWidth}
			showValue={knob.showValue}
			valuePosition={knob.valuePosition}
			valueTemplate={knob.valueTemplate}
			valuePrecision={knob.valuePrecision}
			drag={knob.drag}
			scale={typeof knob.scale === 'string' ? knob.scale : undefined}
			prop:scale={knob.scale}
			prop:formatValue={knob.formatValue}
			origin={knob.origin}
			snap={knob.snap}
			data-rui-formatted={knob.formatValue ? '' : undefined}
			style={knob.size ? { '--rui-knob-size': `${knob.size}px` } : undefined}
		>
			<KnobBody knob={knob} ring={ring} range={range} />
		</RuiKnobElement>
	);
}

type KnobBodyProps = Pick<KnobSurfaceProps, 'ring' | 'range'> & {
	knob: Omit<KnobSurfaceProps, 'props' | 'ring' | 'range'>;
};

function KnobBody({ knob, ring, range }: KnobBodyProps) {
	if (hasKnobPart(knob.parts)) {
		return (
			<div class="rui-knob rui-knob--composed" data-ref="root">
				{replaceKnobParts(knob.parts, (part) => renderPart(part, { knob, ring, range })) as JsxRenderable}
			</div>
		);
	}
	const valueBelow = knob.valuePosition === 'below';
	return (
		<div class={cx('rui-knob', valueBelow && 'rui-knob--value-below')} data-ref="root">
			<span class="rui-knob__label" data-ref="label" hidden={!knob.label}>
				{knob.label}
			</span>
			<KnobControl knob={knob} ring={ring} range={range}>
				<span
					class="rui-knob__value"
					data-ref="centerValue"
					aria-hidden="true"
					hidden={!knob.showValue || valueBelow}
				>
					{ring.valueText}
				</span>
			</KnobControl>
			<span
				class="rui-knob__value rui-knob__value--below"
				data-ref="belowValue"
				aria-hidden="true"
				hidden={!knob.showValue || !valueBelow}
			>
				{ring.valueText}
			</span>
		</div>
	);
}

/** The markup a composed part stands for; `inRing` for one inside the control. */
function renderPart(part: KnobPart, body: KnobBodyProps, inRing = false): JsxRenderable {
	const name = knobPartName(part);
	if (name === 'control') {
		const props = part.props as RuiKnobControlProps;
		return (
			<KnobControl {...body} class={props.class} indicator={props.indicator} disc={props.disc}>
				{replaceKnobParts(props.children, (inner) => renderPart(inner, body, true))}
			</KnobControl>
		);
	}
	if (name === 'value') {
		const { class: className } = part.props as RuiKnobValueProps;
		return (
			<span
				class={cx('rui-knob__value', !inRing && 'rui-knob__value--below', className)}
				data-ref="value"
				aria-hidden="true"
			>
				{body.ring.valueText}
			</span>
		);
	}
	const { children, class: className } = part.props as RuiKnobLabelProps;
	/* Only a label without content of its own is filled by the host, which would overwrite any. */
	return children == null ? (
		<span class={cx('rui-knob__label', className)} data-ref="label" aria-hidden="true" hidden={!body.knob.label}>
			{body.knob.label}
		</span>
	) : (
		<span class={cx('rui-knob__label', className)} aria-hidden="true">
			{children}
		</span>
	);
}

function KnobControl({
	knob,
	ring,
	range,
	indicator,
	disc,
	class: className,
	children,
}: KnobBodyProps & { indicator?: boolean; disc?: boolean; class?: string; children?: unknown }) {
	return (
		<button
			type="button"
			class={cx('rui-knob__control', className)}
			data-ref="control"
			data-knob-control
			role="slider"
			aria-label={knob.label || undefined}
			aria-valuemin={range.lowerBound}
			aria-valuemax={range.upperBound}
			aria-valuenow={knob.value}
			aria-valuetext={ring.valueText}
			aria-readonly={knob.readOnly}
			disabled={knob.disabled}
		>
			<svg class="rui-knob__svg" viewBox="0 0 100 100" aria-hidden="true">
				{disc ? (
					<circle class="rui-knob__disc" cx="50" cy="50" r={Math.max(0, ring.radius - ring.strokeWidth)} />
				) : null}
				<circle
					class="rui-knob__track"
					data-ref="track"
					cx="50"
					cy="50"
					r={ring.radius}
					fill="none"
					stroke-width={ring.strokeWidth}
					stroke-dasharray={`${ring.arcLength} ${ring.circumference}`}
					transform={`rotate(${ring.startAngle} 50 50)`}
				/>
				<circle
					class="rui-knob__progress"
					data-ref="progress"
					cx="50"
					cy="50"
					r={ring.radius}
					fill="none"
					stroke-width={ring.strokeWidth}
					stroke-dasharray={`${ring.progressLength} ${ring.circumference}`}
					stroke-dashoffset={ring.progressOffset}
					transform={`rotate(${ring.startAngle} 50 50)`}
				/>
				{indicator ? (
					<line
						class="rui-knob__indicator"
						data-ref="indicator"
						x1="58"
						y1="50"
						x2={50 + Math.max(8, ring.radius - ring.strokeWidth)}
						y2="50"
						transform={`rotate(${ring.angle} 50 50)`}
					/>
				) : null}
			</svg>
			{children as JsxRenderable}
		</button>
	);
}
