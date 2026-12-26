import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { RuiKnob } from './knob';
import { RuiKnobControl, RuiKnobLabel, RuiKnobValue } from './knob-parts';
import { RuiKnob as RuiKnobElement } from './knob.script';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';

const meta = {
	title: 'Components/Knob',
	component: RuiKnob,
	parameters: { radiant: { element: RuiKnobElement, cssImports: ['./knob.css'] } },
	args: { label: 'Gain', value: 50, min: 0, max: 100, step: 1, name: 'gain' },
} satisfies Meta<typeof RuiKnob>;

export default meta;
type Story = StoryObj<typeof meta>;

const getControl = (canvasElement: HTMLElement) =>
	canvasElement.querySelector('rui-knob [role="slider"]') as HTMLButtonElement;

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-knob') as HTMLElement;
		const control = getControl(canvasElement);

		await step('renders the configured accessible value', async () => {
			await expect(control).toHaveAttribute('aria-valuenow', '50');
			await expect(canvasElement.querySelector('.rui-knob__value')).toHaveTextContent('50');
		});

		await step('arrow keys update the value and dispatch change', async () => {
			const emissions: number[] = [];
			host.addEventListener('change', () => emissions.push(Reflect.get(host, 'value')));
			control.focus();
			await userEvent.keyboard('{ArrowRight}{PageUp}');
			await expect(host).toHaveAttribute('value', '61');
			await expect(control).toHaveAttribute('aria-valuenow', '61');
			await expect(emissions).toEqual([51, 61]);
		});
	},
};

export const FractionalStep: Story = {
	args: { label: 'Mix', value: 0.2, min: 0, max: 1, step: 0.1, name: 'mix' },
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-knob') as HTMLElement;
		const control = getControl(canvasElement);

		await step('keeps the stored value and formats the readout', async () => {
			control.focus();
			await userEvent.keyboard('{ArrowRight}');
			const stored = Number(host.getAttribute('value'));
			await expect(stored).toBeCloseTo(0.3, 10);
			await expect(stored).not.toBe(0.3);
			await expect(control).toHaveAttribute('aria-valuenow', String(stored));
			await expect(control).toHaveAttribute('aria-valuetext', '0.3');
			await expect(canvasElement.querySelector('.rui-knob__value')).toHaveTextContent('0.3');
		});
	},
};

export const ValuePrecision: Story = {
	args: { label: 'Mix', value: 0.343, min: 0, max: 1, step: 0.001, valuePrecision: 2, name: 'mix' },
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-knob') as HTMLElement;
		const control = getControl(canvasElement);

		await step('shows fewer fraction digits than the stored value', async () => {
			const stored = Number(host.getAttribute('value'));
			await expect(stored).toBeCloseTo(0.343, 10);
			await expect(control).toHaveAttribute('aria-valuenow', String(stored));
			await expect(control).toHaveAttribute('aria-valuetext', '0.34');
			await expect(canvasElement.querySelector('.rui-knob__value')).toHaveTextContent('0.34');
		});
	},
};

export const ReadOnly: Story = {
	render: () => <RuiKnob label="Gain" value={50} min={0} max={100} step={1} readOnly />,
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		await step('remains focusable without accepting keyboard changes', async () => {
			const host = canvasElement.querySelector('rui-knob') as HTMLElement;
			const control = getControl(canvasElement);
			await expect(control).toHaveAttribute('aria-readonly', 'true');
			control.focus();
			await userEvent.keyboard('{ArrowRight}');
			await expect(control).toHaveFocus();
			await expect(host).toHaveAttribute('value', '50');
		});
	},
};

export const HiddenValue: Story = {
	args: { showValue: false, valueTemplate: '{value} dB' },
};

export const ValueBelow: Story = {
	args: { valuePosition: 'below', valueTemplate: '{value} dB' },
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		await step('renders its value after the knob button', async () => {
			const root = canvasElement.querySelector('.rui-knob') as HTMLElement;
			const value = canvasElement.querySelector('.rui-knob__value--below') as HTMLElement;
			await expect(root).toHaveClass('rui-knob--value-below');
			await expect(value).toHaveClass('rui-knob__value--below');
			await expect(value).toHaveTextContent('50 dB');
		});
	},
};

export const Compact: Story = {
	args: { size: 30 },
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		await step('uses the explicit size for the visible ring while preserving a 44px target', async () => {
			const host = canvasElement.querySelector('rui-knob') as HTMLElement;
			const control = getControl(canvasElement);
			const svg = canvasElement.querySelector('.rui-knob__svg') as SVGSVGElement;

			await expect(host.style.getPropertyValue('--rui-knob-size')).toBe('30px');
			await expect(getComputedStyle(svg).inlineSize).toBe('30px');
			await expect(getComputedStyle(control).inlineSize).toBe('44px');
		});
	},
};

export const Frequency: Story = {
	args: {
		label: 'Cutoff',
		value: 632,
		min: 20,
		max: 20_000,
		scale: 'log',
		drag: 'relative',
		formatValue: (value: number) => `${value} Hz`,
		children: [<RuiKnobControl indicator disc />, <RuiKnobLabel />, <RuiKnobValue />],
	},
	play: async ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const control = getControl(canvasElement);
		await expect(control).toHaveAttribute('aria-valuetext', '632 Hz');
		control.focus();
		await userEvent.keyboard('{ArrowUp}');
		await expect(control).toHaveAttribute('aria-valuetext', '677 Hz');
	},
};
