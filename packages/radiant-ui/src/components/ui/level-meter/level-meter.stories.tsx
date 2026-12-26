import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect } from 'storybook/test';
import { RuiKnob, RuiKnobControl, RuiKnobLabel, RuiKnobValue } from '../knob';
import { RuiSlider } from '../slider';
import { RuiLevelMeter, RuiLevelMeterElement } from './index';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';

const meta = {
	title: 'Components/Level Meter',
	component: RuiLevelMeter,
	parameters: {
		radiant: {
			element: RuiLevelMeterElement,
			cssImports: ['./level-meter.css', '../knob/knob.css', '../slider/slider.css'],
		},
	},
	args: { label: 'Master', channels: 2, peakHold: 1500, min: -60, max: 6 },
} satisfies Meta<typeof RuiLevelMeter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const meter = canvasElement.querySelector('rui-level-meter') as RuiLevelMeterElement;
		await expect(meter.showLevels([-6, -12], 0)).toBe(true);
		await expect(canvasElement.querySelectorAll('canvas')).toHaveLength(1);
	},
};

const muted = 'color-mix(in oklab, var(--on-surface) var(--rui-text-muted-mix, 66%), transparent)';

const STRIP_CSS = `
.strip {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.75rem;
	padding: 0.75rem;
	min-inline-size: 7rem;
	background: var(--surface-container-low, var(--surface));
	border: 1px solid var(--border);
	border-radius: var(--border-radius-md, 0.375rem);
	color: var(--on-surface);
	font-size: 0.75rem;
	line-height: 1;
	font-variant-numeric: tabular-nums;
}
.strip__name { font-size: 0.875rem; font-weight: 600; }
.strip__value, .strip .rui-slider__mark, .strip .rui-knob__value { color: ${muted}; }
.strip__body {
	display: flex;
	justify-content: center;
	gap: 0.5rem;
	block-size: 15rem;
	--rui-slider-header-display: none;
}
.strip rui-slider { --rui-slider-height: 100%; --rui-slider-track-length: 100%; --rui-slider-thumb-size: 1rem; }
.strip .rui-slider__mark { font-size: 0.6875rem; min-inline-size: 1.25rem; text-align: end; }
.strip rui-level-meter { --rui-level-meter-length: 15rem; --rui-level-meter-radius: 2px; }
.strip .rui-knob { gap: 0.25rem; font-size: 0.75rem; }
.strip .rui-knob__value { font-size: inherit; line-height: inherit; }
.strip rui-knob { --rui-knob-value-width: 4ch; }
`;

const MARKS = [6, 0, -12, -24, -36, -60].map((value) => ({ value, label: String(value) }));
const decibels = (value: number) => `${value} dB`;
const panText = (value: number) => (value === 0 ? 'C' : `${Math.abs(value)} ${value < 0 ? 'L' : 'R'}`);

function showFaderValue(event: Event) {
	const slider = event.target as HTMLElement & { value: number[] };
	if (slider.localName !== 'rui-slider') return;
	slider.closest('.strip')!.querySelector('output')!.textContent = decibels(slider.value[0]);
}

function Strip({ name, level, pan }: { name: string; level: number; pan: number }) {
	return (
		<div class="strip" on:input={showFaderValue}>
			<span class="strip__name">{name}</span>
			<div class="strip__body">
				<RuiSlider
					orientation="vertical"
					label={`${name} level`}
					min={-60}
					max={6}
					value={level}
					drag="relative"
					marks={MARKS}
					formatValue={decibels}
				/>
				<RuiLevelMeter
					orientation="vertical"
					channels={2}
					peakHold={1500}
					min={-60}
					max={6}
					warm={-12}
					hot={0}
				/>
			</div>
			<output class="strip__value">{decibels(level)}</output>
			<RuiKnob
				label={`${name} pan`}
				min={-50}
				max={50}
				value={pan}
				origin={0}
				drag="relative"
				size={44}
				formatValue={panText}
			>
				<RuiKnobControl indicator disc />
				<RuiKnobLabel>Pan</RuiKnobLabel>
				<RuiKnobValue />
			</RuiKnob>
		</div>
	);
}

export const MixerStrip: Story = {
	render: () => (
		<div style={{ display: 'inline-flex', gap: '0.5rem' }}>
			<style>{STRIP_CSS}</style>
			<Strip name="Drums" level={0} pan={0} />
			<Strip name="Bass" level={-6} pan={-20} />
			<Strip name="Keys" level={-18} pan={30} />
		</div>
	),
	play: async ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const meters = [...canvasElement.querySelectorAll('rui-level-meter')] as RuiLevelMeterElement[];
		for (const [index, meter] of meters.entries()) {
			meter.showLevels([-3 - index * 9, -6 - index * 9], 0);
		}
		await expect(canvasElement.querySelectorAll('[role="slider"]:not([hidden])')).toHaveLength(6);
		await expect(canvasElement.querySelector('[role="img"]')).toHaveAttribute('aria-label', 'Level');
	},
};
