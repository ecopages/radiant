import type { JsxRenderable } from '@ecopages/jsx';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiKnob } from './knob/knob';
import { RuiMeter } from './meter/meter.script';
import { RuiSlider } from './slider/slider';

/** The server markup of 0.11.1: what is not used must not show in it. */
describe('default server markup', () => {
	it.each<[string, () => JsxRenderable, string]>([
		[
			'a knob',
			() => <RuiKnob />,
			'<rui-knob value="50" min="0" max="100" step="1" value-precision="NaN" stroke-width="14" show-value="true" value-position="center" value-template="{value}" label><div class="rui-knob" data-ref="root"><span class="rui-knob__label" data-ref="label" hidden></span><button class="rui-knob__control" type="button" data-ref="control" data-knob-control="true" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50" aria-readonly="false"><svg class="rui-knob__svg" viewBox="0 0 100 100" aria-hidden="true"><circle class="rui-knob__track" data-ref="track" cx="50" cy="50" r="43" fill="none" stroke-width="14" stroke-dasharray="225.1474735072685 270.1769682087222" transform="rotate(120 50 50)"></circle><circle class="rui-knob__progress" data-ref="progress" cx="50" cy="50" r="43" fill="none" stroke-width="14" stroke-dasharray="112.57373675363425 270.1769682087222" transform="rotate(120 50 50)"></circle></svg><span class="rui-knob__value" data-ref="centerValue" aria-hidden="true">50</span></button><span class="rui-knob__value rui-knob__value--below" data-ref="belowValue" aria-hidden="true" hidden>50</span></div></rui-knob>',
		],
		[
			'a named knob',
			() => <RuiKnob label="Gain" name="g" value={20} />,
			'<rui-knob name="g" value="20" min="0" max="100" step="1" value-precision="NaN" label="Gain" stroke-width="14" show-value="true" value-position="center" value-template="{value}"><div class="rui-knob" data-ref="root"><span class="rui-knob__label" data-ref="label">Gain</span><button class="rui-knob__control" type="button" data-ref="control" data-knob-control="true" role="slider" aria-label="Gain" aria-valuemin="0" aria-valuemax="100" aria-valuenow="20" aria-valuetext="20" aria-readonly="false"><svg class="rui-knob__svg" viewBox="0 0 100 100" aria-hidden="true"><circle class="rui-knob__track" data-ref="track" cx="50" cy="50" r="43" fill="none" stroke-width="14" stroke-dasharray="225.1474735072685 270.1769682087222" transform="rotate(120 50 50)"></circle><circle class="rui-knob__progress" data-ref="progress" cx="50" cy="50" r="43" fill="none" stroke-width="14" stroke-dasharray="45.0294947014537 270.1769682087222" transform="rotate(120 50 50)"></circle></svg><span class="rui-knob__value" data-ref="centerValue" aria-hidden="true">20</span></button><span class="rui-knob__value rui-knob__value--below" data-ref="belowValue" aria-hidden="true" hidden>20</span></div></rui-knob>',
		],
		[
			'a slider',
			() => <RuiSlider />,
			'<rui-slider variant="single" orientation="horizontal" value="50" min="0" max="100" step="1" value-precision="NaN" min-distance="0" label><div class="rui-slider rui-slider--single" data-ref="root"><div class="rui-slider__header" data-ref="header" hidden><span class="rui-slider__label" data-ref="label" hidden></span><span class="rui-slider__value" data-default-value="true" hidden data-ref="value" aria-hidden="true">50</span></div><div class="rui-slider__range"><div class="rui-slider__range-track" data-ref="rangeTrack" style="--rui-slider-fill-start: 0%; --rui-slider-fill-size: 50%; --rui-slider-value: 50%; --rui-slider-min: 50%; --rui-slider-max: 50%"><div class="rui-slider__range-fill" data-ref="rangeFill"></div><button class="rui-slider__thumb" type="button" data-ref="singleThumb" data-thumb="value" role="slider" tabindex="0" aria-label="Value" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50" aria-orientation="horizontal" aria-readonly="false"></button><button class="rui-slider__thumb" type="button" data-ref="rangeMinThumb" data-thumb="min" role="slider" tabindex="-1" aria-label="Minimum value" aria-valuemin="0" aria-valuemax="50" aria-valuenow="50" aria-valuetext="50" disabled hidden aria-orientation="horizontal" aria-readonly="false"></button><button class="rui-slider__thumb" type="button" data-ref="rangeMaxThumb" data-thumb="max" role="slider" tabindex="-1" aria-label="Maximum value" aria-valuemin="50" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50" disabled hidden aria-orientation="horizontal" aria-readonly="false"></button></div></div></div></rui-slider>',
		],
		[
			'a slider with its readout',
			() => <RuiSlider label="Level" showValue value={20} />,
			'<rui-slider variant="single" orientation="horizontal" value="20" min="0" max="100" step="1" value-precision="NaN" min-distance="0" label="Level" show-value="true"><div class="rui-slider rui-slider--single" data-ref="root"><div class="rui-slider__header" data-ref="header"><span class="rui-slider__label" data-ref="label">Level</span><span class="rui-slider__value" data-default-value="true" data-ref="value" aria-hidden="true">20</span></div><div class="rui-slider__range"><div class="rui-slider__range-track" data-ref="rangeTrack" style="--rui-slider-fill-start: 0%; --rui-slider-fill-size: 20%; --rui-slider-value: 20%; --rui-slider-min: 20%; --rui-slider-max: 20%"><div class="rui-slider__range-fill" data-ref="rangeFill"></div><button class="rui-slider__thumb" type="button" data-ref="singleThumb" data-thumb="value" role="slider" tabindex="0" aria-label="Level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="20" aria-valuetext="20" aria-orientation="horizontal" aria-readonly="false"></button><button class="rui-slider__thumb" type="button" data-ref="rangeMinThumb" data-thumb="min" role="slider" tabindex="-1" aria-label="Level minimum" aria-valuemin="0" aria-valuemax="20" aria-valuenow="20" aria-valuetext="20" disabled hidden aria-orientation="horizontal" aria-readonly="false"></button><button class="rui-slider__thumb" type="button" data-ref="rangeMaxThumb" data-thumb="max" role="slider" tabindex="-1" aria-label="Level maximum" aria-valuemin="20" aria-valuemax="100" aria-valuenow="20" aria-valuetext="20" disabled hidden aria-orientation="horizontal" aria-readonly="false"></button></div></div></div></rui-slider>',
		],
		[
			'a range slider',
			() => <RuiSlider variant="range" />,
			'<rui-slider variant="range" orientation="horizontal" value="25,75" min="0" max="100" step="1" value-precision="NaN" min-distance="0" label><div class="rui-slider rui-slider--range" data-ref="root"><div class="rui-slider__header" data-ref="header" hidden><span class="rui-slider__label" data-ref="label" hidden></span><span class="rui-slider__value" data-default-value="true" hidden data-ref="value" aria-hidden="true">25 – 75</span></div><div class="rui-slider__range"><div class="rui-slider__range-track" data-ref="rangeTrack" style="--rui-slider-fill-start: 25%; --rui-slider-fill-size: 50%; --rui-slider-value: 25%; --rui-slider-min: 25%; --rui-slider-max: 75%"><div class="rui-slider__range-fill" data-ref="rangeFill"></div><button class="rui-slider__thumb" type="button" data-ref="singleThumb" data-thumb="value" role="slider" tabindex="-1" aria-label="Value" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25" aria-valuetext="25" disabled hidden aria-orientation="horizontal" aria-readonly="false"></button><button class="rui-slider__thumb" type="button" data-ref="rangeMinThumb" data-thumb="min" role="slider" tabindex="0" aria-label="Minimum value" aria-valuemin="0" aria-valuemax="75" aria-valuenow="25" aria-valuetext="25" aria-orientation="horizontal" aria-readonly="false"></button><button class="rui-slider__thumb" type="button" data-ref="rangeMaxThumb" data-thumb="max" role="slider" tabindex="0" aria-label="Maximum value" aria-valuemin="25" aria-valuemax="100" aria-valuenow="75" aria-valuetext="75" aria-orientation="horizontal" aria-readonly="false"></button></div></div></div></rui-slider>',
		],
		[
			'a meter',
			() => <RuiMeter />,
			'<rui-meter value="0" min="0" max="100" label><div class="rui-meter"><meter class="rui-meter__bar" min="0" max="100" value="0">0%</meter><div class="rui-meter__track" style="--rui-meter-percent: 0%" aria-hidden="true"><div class="rui-meter__fill"></div></div><span class="rui-meter__value" aria-hidden="true">0%</span></div></rui-meter>',
		],
		[
			'a named meter',
			() => <RuiMeter label="Disk" value={30} />,
			'<rui-meter value="30" min="0" max="100" label="Disk"><div class="rui-meter"><span class="rui-meter__label">Disk</span><meter class="rui-meter__bar" min="0" max="100" value="30" aria-label="Disk">30%</meter><div class="rui-meter__track" style="--rui-meter-percent: 30%" aria-hidden="true"><div class="rui-meter__fill"></div></div><span class="rui-meter__value" aria-hidden="true">30%</span></div></rui-meter>',
		],
	])('of %s is as it was', (_, view, markup) => {
		expect(withRadiantServerCustomElementRenderBridge(() => renderToString(view()))).toBe(markup);
	});
});
