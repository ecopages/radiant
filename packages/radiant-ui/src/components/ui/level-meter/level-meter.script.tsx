import type { WithoutChildren } from '../../../lib/without-children';
import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, onEvent, onUpdated, prop, state } from '@ecopages/radiant';
import { ResizeController } from '../../../controllers/resize-controller';
import { createValueModel } from '@/lib/value-model';
import { scaleTransform, type RuiValueScaleOption } from '@/lib/value-scale';

export type RuiLevelMeterOrientation = 'horizontal' | 'vertical';

export type RuiLevelMeterProps = {
	label?: string;
	min?: number;
	max?: number;
	orientation?: RuiLevelMeterOrientation;
	/** How many levels are shown side by side. Default `1`. */
	channels?: number;
	/** Milliseconds a peak mark stays before it falls; `0` shows none. */
	peakHold?: number;
	/** How the levels are spread along the bar. Default linear. */
	scale?: RuiValueScaleOption;
	/** The level from which a bar has its warm color. */
	warm?: number;
	/** The level from which a bar has its hot color. */
	hot?: number;
};

type RuiLevelMeterBindings = {
	label: string;
	channels: number;
	orientation: RuiLevelMeterOrientation;
	revision: number;
};

/** A peak mark: the position it was last set to, and when. */
type Peak = { level: number; time: number };

/** What the canvas is painted with, read from its computed style. */
type Paint = { fill: string; warm: string; hot: string; track: string; peak: string; gap: number; tint: number };

/** A stretch of every bar, ending `to` pixels along it. Its `tint` shows on the empty part, to mark the zone. */
type Zone = { to: number; color: string; tint: boolean };

/** The share of the bar a peak mark falls in a millisecond once its hold is over. */
const PEAK_FALL_PER_MS = 0.0005;
const MAX_CHANNELS = 64;
/** The peak mark's line, in CSS pixels. */
const PEAK_LINE = 2;

/** The bars of a canvas, in its own pixels. */
type Bars = {
	vertical: boolean;
	/** The length of a bar. */
	along: number;
	thickness: number;
	gap: number;
	line: number;
};

function measureBars(canvas: HTMLCanvasElement, vertical: boolean, count: number, cssGap: number): Bars {
	const across = vertical ? canvas.width : canvas.height;
	const gap = Math.round(cssGap * window.devicePixelRatio);
	return {
		vertical,
		along: vertical ? canvas.height : canvas.width,
		thickness: (across - (count - 1) * gap) / count,
		gap,
		line: Math.max(1, Math.round(PEAK_LINE * window.devicePixelRatio)),
	};
}

/** Draws one bar filled to `fill` pixels, with its peak mark ending at `mark`, `0` for none. */
function drawBar(
	context: CanvasRenderingContext2D,
	{ vertical, along, thickness, gap, line }: Bars,
	paint: Paint,
	zones: readonly Zone[],
	index: number,
	fill: number,
	mark: number,
): void {
	const start = Math.round(index * (thickness + gap));
	const size = Math.round(index * (thickness + gap) + thickness) - start;
	/** A span `from` to `to` pixels along the bar, which a vertical one counts from its bottom. */
	const span = (color: string, from: number, to: number) => {
		if (to <= from) return;
		context.fillStyle = color;
		if (vertical) context.fillRect(start, along - to, size, to - from);
		else context.fillRect(from, start, to - from, size);
	};

	if (vertical) context.clearRect(start, 0, size, along);
	else context.clearRect(0, start, along, size);
	let from = 0;
	for (const { to, color, tint } of zones) {
		/* A tint over the track would turn muddy, so a zone takes its place. */
		const isTinted = tint && paint.tint > 0;
		context.globalAlpha = isTinted ? paint.tint : 1;
		span(isTinted ? color : paint.track, Math.max(from, fill), to);
		context.globalAlpha = 1;
		span(color, from, Math.min(to, fill));
		from = to;
	}
	if (mark > 0) span(paint.peak, mark - line, mark);
}

/**
 * `<rui-level-meter>` — a bar for each channel of a level that changes many times a second, such as a signal level.
 *
 * Derived Tree: the host `render()` owns the label and one canvas for all channels. Show levels with `showLevels()`,
 * which draws only the channels in which a pixel changes, and costs no layout and no render.
 *
 * @element rui-level-meter
 * @attr {string} label - Accessible name, shown beside the bars. Default: `'Level'` as the name, nothing shown.
 * @attr {number} min - Level of an empty bar. Default: `0`.
 * @attr {number} max - Level of a full bar. Default: `100`.
 * @attr {('horizontal'|'vertical')} orientation - A vertical bar fills from the bottom. Default: `horizontal`.
 * @attr {number} channels - Number of bars, such as `2` for stereo. Default: `1`.
 * @attr {number} peak-hold - Milliseconds a peak mark stays before it falls; `0` shows none. Default: `0`.
 * @attr {('linear'|'log')} scale - How the levels are spread; the property also takes a `RuiValueScale`.
 * @attr {number} warm - Level from which the bars have the warm color, tinted while empty. Default: none.
 * @attr {number} hot - Level from which the bars have the hot color, tinted while empty. Default: none.
 *
 * @remarks
 * The meter shows what it is given: the caller measures the level and applies its decay, and the meter owns only
 * the peak marks. It is one image named by `label`, and its levels are never announced, since a reading that changes
 * many times a second cannot be followed by ear. Where a level matters, such as clipping, announce that event. For a
 * value that holds still, such as a battery or a quota, use `rui-meter`, which assistive technology can read.
 *
 * The colors are read from the custom properties when they change, not for each frame, and the canvas follows its
 * size and the device pixel ratio.
 *
 * @example
 * ```ts
 * createFrameLoopController(host, {
 *   onFrame: (time) => meter.showLevels(analyser.levels(), time),
 * });
 * ```
 *
 * @cssclass rui-level-meter - Root (`role="img"`).
 * @cssclass rui-level-meter--vertical - Root of a vertical meter.
 * @cssclass rui-level-meter__label - Visible label.
 * @cssclass rui-level-meter__canvas - The bars.
 *
 * @cssprop --rui-level-meter-fill-color - Filled part. Default: `--primary`.
 * @cssprop --rui-level-meter-warm-color - Filled part from `warm` on. Default: a clear amber mixed from `--warning-light` and `--warning`.
 * @cssprop --rui-level-meter-hot-color - Filled part from `hot` on. Default: a clear red mixed from `--error-light` and `--error`.
 * @cssprop --rui-level-meter-zone-opacity - How much of a zone's color its empty part shows; `0` leaves it as the rest
 *   of the empty part. Default: `0.35`.
 * @cssprop --rui-level-meter-track-color - Empty part. Default: `--rui-track-color` / `--rui-track-fill`.
 * @cssprop --rui-level-meter-peak-color - Peak mark. Default: `--on-surface`.
 * @cssprop --rui-level-meter-thickness - Thickness of one bar. Default: `0.5rem`.
 * @cssprop --rui-level-meter-length - Length of the bars. Default: `12rem`; `100%` fills the height of its place.
 * @cssprop --rui-level-meter-gap - Space between bars. Default: `2px`.
 * @cssprop --rui-track-inset - Space above and below the bars of a vertical meter. Default: `0.5rem`. Shared with
 *   `rui-slider`.
 * @cssprop --rui-level-meter-radius - Corner radius of the bars as a whole. Default: `--radius-control`.
 */
@customElement('rui-level-meter')
export class RuiLevelMeter extends RadiantElement<RuiLevelMeterBindings> {
	declare readonly [JSX_PROPS]?: WithoutChildren<RuiLevelMeterProps>;

	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: Number, defaultValue: 0 }) min: number;
	@prop({ type: Number, defaultValue: 100 }) max: number;
	@prop({ type: String, reflect: true, defaultValue: 'horizontal' }) orientation: RuiLevelMeterOrientation;
	@prop({ type: Number, defaultValue: 1 }) channels: number;
	@prop({ type: Number, attribute: 'peak-hold', defaultValue: 0 }) peakHold: number;
	@prop({ type: String, transform: scaleTransform })
	scale: RuiValueScaleOption | undefined;
	@prop({ type: Number, defaultValue: Number.NaN }) warm: number;
	@prop({ type: Number, defaultValue: Number.NaN }) hot: number;

	/** Counts the changes `render()` reads through `channels` and `orientation`. */
	@state revision = 0;

	private peaks: Array<Peak | undefined> = [];
	/** The position of each bar and of its peak mark, as last shown. */
	private shown: Array<{ position: number; peak: number }> = [];
	/** The pixels drawn for each channel, to draw again only what differs. */
	private drawn: string[] = [];
	private paint: Paint | undefined;
	private isSized = false;
	/** The size the observer last reported. */
	private box: ResizeObserverEntry | undefined;
	private positionOf: ((level: number) => number) | undefined;
	private resize: ResizeController | null = null;
	/** The levels last shown and when, to place them again in another range. */
	private levels: readonly number[] = [];
	private time = 0;
	private ratioQuery: MediaQueryList | null = null;

	protected override onConnected(): void {
		this.observeSize();
		this.watchRatio();
		/* `contextrestored` does not bubble, so it is caught on its way down. */
		this.addEventListener('contextrestored', this.onContextRestored, true);
		this.registerCleanupCallback(() => {
			this.resize?.destroy();
			this.removeEventListener('contextrestored', this.onContextRestored, true);
			this.box = undefined;
			this.ratioQuery?.removeEventListener('change', this.onRatio);
			this.ratioQuery = null;
			this.isSized = false;
			this.paint = undefined;
		});
	}

	/** @remarks WebKit throws for `device-pixel-content-box`; there the CSS size times the ratio has to do. */
	private observeSize(): void {
		const observe = (options?: ResizeObserverOptions) => {
			this.resize = new ResizeController({
				getTargets: () => [this.canvas],
				onResize: ([entry]) => this.fit(entry),
				options,
			});
			this.resize.attach();
		};
		try {
			observe({ box: 'device-pixel-content-box' });
		} catch {
			observe();
		}
	}

	@onUpdated(['channels', 'orientation', 'label'])
	onShapeUpdated(): void {
		this.peaks.length = this.channelCount;
		this.shown.length = Math.min(this.shown.length, this.channelCount);
		this.drawn = [];
		this.revision += 1;
		if (this.isSized) {
			this.draw();
		}
	}

	@onUpdated(['min', 'max', 'scale', 'warm', 'hot'])
	onRangeUpdated(): void {
		this.positionOf = undefined;
		this.drawn = [];
		if (this.shown.length > 0) {
			this.measure();
		}
		if (this.isSized) {
			this.draw();
		}
	}

	/** @remarks The canvas transitions the colors it is painted with, so any change of them ends here. */
	@onEvent({ selector: '.rui-level-meter__canvas', type: 'transitionend' })
	onPaintChanged(): void {
		this.paint = undefined;
		this.drawn = [];
		if (this.isSized) {
			this.draw();
		}
	}

	/** A restored context is empty, so everything is drawn again. */
	private readonly onContextRestored = (): void => {
		this.onPaintChanged();
	};

	/**
	 * Shows one level for each channel, without a render.
	 *
	 * @param levels - Levels between `min` and `max`; a channel without one is empty.
	 * @param time - The time of the frame in milliseconds, as `onFrame` of a frame loop gives it, by which a peak
	 *   mark holds and falls at the same pace at any frame rate.
	 * @returns Whether a bar or a peak mark is still up, so that a frame loop goes on. `false` while disconnected.
	 */
	showLevels(levels: readonly number[], time: number = performance.now()): boolean {
		if (!this.isConnected) {
			return false;
		}
		this.levels = levels.slice(0, this.channelCount);
		this.time = time;
		const isUp = this.measure();

		if (this.isSized) {
			this.draw();
		}
		return isUp;
	}

	/** Places the levels of the last `showLevels`; `true` while a bar or a peak mark is up. */
	private measure(): boolean {
		const positionOf = this.positions();
		const lowest = Math.min(this.min, this.max);
		let isUp = false;
		for (let index = 0; index < this.channelCount; index += 1) {
			const level = this.levels[index] ?? lowest;
			const position = positionOf(level);
			const peak = this.peakAt(index, level, position, this.time);
			this.shown[index] = { position, peak };
			isUp ||= position > 0 || peak > 0;
		}
		return isUp;
	}

	private get canvas(): HTMLCanvasElement | null {
		return this.querySelector<HTMLCanvasElement>('.rui-level-meter__canvas');
	}

	/** Where a level sits from 0 to 1; kept between frames until `min`, `max` or `scale` change. */
	private positions(): (level: number) => number {
		this.positionOf ??= createValueModel({
			min: this.min,
			max: this.max,
			step: 1,
			scale: this.scale,
			snap: 'input',
		}).positionOf;
		return this.positionOf;
	}

	/**
	 * Gives the canvas one pixel for each of the screen's, then draws it again, which a new size requires.
	 *
	 * @remarks
	 * The size comes from the observer alone, so that no frame reads layout. A meter without one, as when it is
	 * hidden, draws nothing until the observer reports one.
	 */
	private fit(entry = this.box): void {
		const canvas = this.canvas;
		if (!canvas || !entry) {
			return;
		}
		this.box = entry;
		const device = entry.devicePixelContentBoxSize?.[0];
		const { width: cssWidth, height: cssHeight } = entry.contentRect;
		const width = Math.round(device ? device.inlineSize : cssWidth * window.devicePixelRatio);
		const height = Math.round(device ? device.blockSize : cssHeight * window.devicePixelRatio);
		if (width === 0 || height === 0) {
			this.isSized = false;
			return;
		}
		canvas.width = width;
		canvas.height = height;
		this.isSized = true;
		this.paint = undefined;
		this.drawn = [];
		this.draw();
	}

	private readPaint(canvas: HTMLCanvasElement): Paint {
		const style = getComputedStyle(canvas);
		return {
			fill: style.color,
			warm: style.borderBlockStartColor,
			hot: style.borderBlockEndColor,
			track: style.textDecorationColor,
			peak: style.caretColor,
			gap: Number.parseFloat(style.columnGap) || 0,
			tint: Number.parseFloat(style.strokeOpacity),
		};
	}

	/**
	 * @remarks Each channel is compared in whole pixels, so a level that moves by less than one draws nothing.
	 */
	private draw(): void {
		const canvas = this.canvas;
		const context = canvas?.getContext('2d');
		if (!canvas || !context) {
			return;
		}
		const paint = (this.paint ??= this.readPaint(canvas));
		const bars = measureBars(canvas, this.orientation === 'vertical', this.channelCount, paint.gap);

		const zones = this.zones(paint, bars.along);

		for (let index = 0; index < this.channelCount; index += 1) {
			const { position = 0, peak = 0 } = this.shown[index] ?? {};
			const fill = Math.round(position * bars.along);
			const mark = peak > 0 ? Math.max(bars.line, Math.round(peak * bars.along)) : 0;
			const key = `${fill} ${mark}`;
			if (this.drawn[index] !== key) {
				this.drawn[index] = key;
				drawBar(context, bars, paint, zones, index, fill, mark);
			}
		}
	}

	private zones(paint: Paint, along: number): Zone[] {
		const positionOf = this.positions();
		const at = (level: number) => (Number.isFinite(level) ? Math.round(positionOf(level) * along) : along);
		const hot = at(this.hot);
		return [
			{ to: Math.min(at(this.warm), hot), color: paint.fill, tint: false },
			{ to: hot, color: paint.warm, tint: true },
			{ to: along, color: paint.hot, tint: true },
		];
	}

	/** @remarks Zoom and a move to another screen change the ratio without always changing the CSS size. */
	private watchRatio(): void {
		this.ratioQuery?.removeEventListener('change', this.onRatio);
		this.ratioQuery = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
		this.ratioQuery.addEventListener('change', this.onRatio);
	}

	private readonly onRatio = (): void => {
		this.fit();
		this.watchRatio();
	};

	private get channelCount(): number {
		return Math.min(MAX_CHANNELS, Math.max(1, Math.trunc(this.channels) || 1));
	}

	/** The position of the peak mark of a channel at `time`, after `level` was shown at `position`; `0` for none. */
	private peakAt(index: number, level: number, position: number, time: number): number {
		if (!(this.peakHold > 0)) {
			return 0;
		}
		const held = this.peaks[index];
		const falling = held
			? this.positions()(held.level) - Math.max(0, time - held.time - this.peakHold) * PEAK_FALL_PER_MS
			: 0;
		if (position >= falling) {
			this.peaks[index] = position > 0 ? { level, time } : undefined;
			return position;
		}
		return falling;
	}

	override render() {
		const vertical = this.orientation === 'vertical';
		return (
			<div
				class={vertical ? 'rui-level-meter rui-level-meter--vertical' : 'rui-level-meter'}
				role="img"
				aria-label={this.label || 'Level'}
				data-revision={this.revision}
			>
				{this.label ? <span class="rui-level-meter__label">{this.label}</span> : null}
				<canvas
					class="rui-level-meter__canvas"
					style={{ '--rui-level-meter-channels': String(this.channelCount) }}
				/>
			</div>
		);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-level-meter': RuiLevelMeter;
	}
}
