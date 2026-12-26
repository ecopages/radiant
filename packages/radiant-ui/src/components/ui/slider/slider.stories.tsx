import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiLabel } from '../label';
import { RuiSlider } from './slider';
import { RuiSlider as RuiSliderElement } from './slider.script';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';

const meta = {
	title: 'Components/Slider',
	component: RuiSlider,
	parameters: {
		radiant: {
			element: RuiSliderElement,
			cssImports: ['./slider.css', '../field/field.css', '../label/label.css'],
		},
	},
	args: { value: 21, min: 0, max: 100, step: 1, label: 'Opacity', showValue: true },
} satisfies Meta<typeof RuiSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

const getSingleThumb = (root: HTMLElement) =>
	root.querySelector('rui-slider [data-thumb="value"]') as HTMLButtonElement;

const getValueLabel = (root: HTMLElement) => root.querySelector('rui-slider .rui-slider__value') as HTMLElement;

const parseSliderValue = (host: HTMLElement): number[] =>
	host
		.getAttribute('value')
		?.split(',')
		.map((entry) => Number(entry)) ?? [];

export const Default: Story = {
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const thumb = getSingleThumb(root);

		await step('exposes the current value', async () => {
			await expect(host).toHaveAttribute('value', '21');
			await expect(getValueLabel(root)).toHaveTextContent('21');
		});

		await step('keyboard nudges the thumb', async () => {
			thumb.focus();
			await userEvent.keyboard('{ArrowRight}');
			await expect(host).toHaveAttribute('value', '22');
			await expect(getValueLabel(root)).toHaveTextContent('22');
		});

		await step('pointer drag moves the thumb', async () => {
			const track = root.querySelector('.rui-slider__range-track') as HTMLElement;
			const rect = track.getBoundingClientRect();
			const midY = rect.top + rect.height / 2;
			const startX = rect.left + rect.width * 0.1;
			const endX = rect.left + rect.width * 0.9;
			const emissions: number[][] = [];

			host.addEventListener('input', () => emissions.push([...Reflect.get(host, 'value')]));

			thumb.focus();
			await expect(thumb).toHaveFocus();

			await userEvent.pointer([
				{ keys: '[MouseLeft>]', target: thumb, coords: { clientX: startX, clientY: midY } },
				{ coords: { clientX: endX, clientY: midY } },
				{ keys: '[/MouseLeft]' },
			]);

			await expect(thumb).toHaveFocus();
			await expect(Number(host.getAttribute('value'))).toBeGreaterThan(22);
			await expect(emissions.length).toBeGreaterThan(0);
		});

		await step('switches between single and range presentation without replacing its view', async () => {
			const slider = host as unknown as RuiSliderElement;
			slider.showValue = false;
			await slider.updateComplete;
			await expect(getValueLabel(root)).toHaveAttribute('hidden');
			slider.showValue = true;
			await slider.updateComplete;
			await expect(getValueLabel(root)).not.toHaveAttribute('hidden');

			slider.variant = 'range';
			await slider.updateComplete;
			const [minThumb, maxThumb] = getRangeThumbs(root);

			await expect(getSingleThumb(root)).toHaveAttribute('hidden');
			await expect(minThumb).not.toHaveAttribute('hidden');
			await expect(maxThumb).not.toHaveAttribute('hidden');
		});
	},
};

export const Disabled: Story = {
	args: { disabled: true },
};

export const Vertical: Story = {
	args: {
		orientation: 'vertical',
		value: 40,
		label: 'Volume',
		showValue: true,
	},
	render: (args) => (
		<div style={{ height: '12rem' }}>
			<RuiSlider {...args} />
		</div>
	),
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const thumb = getSingleThumb(root);

		await step('renders a vertical track', async () => {
			await expect(host.querySelector('.rui-slider--vertical')).toBeTruthy();
			await expect(thumb).toHaveAttribute('aria-orientation', 'vertical');
		});

		await step('pointer drag moves the value upward', async () => {
			const track = root.querySelector('.rui-slider__range-track') as HTMLElement;
			const rect = track.getBoundingClientRect();
			const midX = rect.left + rect.width / 2;
			const startY = rect.bottom - rect.height * 0.1;
			const endY = rect.top + rect.height * 0.1;

			thumb.focus();
			await userEvent.pointer([
				{ keys: '[MouseLeft>]', target: thumb, coords: { clientX: midX, clientY: startY } },
				{ coords: { clientX: midX, clientY: endY } },
				{ keys: '[/MouseLeft]' },
			]);

			await expect(Number(host.getAttribute('value'))).toBeGreaterThan(40);
		});
	},
};

const getRangeThumbs = (root: HTMLElement) =>
	Array.from(
		root.querySelectorAll('rui-slider [data-thumb="min"], rui-slider [data-thumb="max"]'),
	) as HTMLButtonElement[];

export const Range: Story = {
	args: {
		variant: 'range',
		label: 'Price',
		min: 0,
		max: 100,
		step: 1,
		value: [20, 80],
		showValue: true,
	},
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const [minThumb, maxThumb] = getRangeThumbs(root);

		await step('shows the current range', async () => {
			await expect(host).toHaveAttribute('value', '20,80');
			await expect(getValueLabel(root)).toHaveTextContent('20 – 80');
		});

		await step('keyboard nudges the minimum thumb', async () => {
			minThumb.focus();
			await userEvent.keyboard('{ArrowRight}');
			await expect(host).toHaveAttribute('value', '21,80');
		});

		await step('keyboard nudges the maximum thumb', async () => {
			maxThumb.focus();
			await userEvent.keyboard('{ArrowLeft}');
			await expect(host).toHaveAttribute('value', '21,79');
		});

		await step('pointer drag moves the minimum thumb', async () => {
			const track = root.querySelector('.rui-slider__range-track') as HTMLElement;
			const rect = track.getBoundingClientRect();
			const midY = rect.top + rect.height / 2;
			const startX = rect.left + rect.width * 0.2;
			const endX = rect.left + rect.width * 0.35;

			minThumb.focus();
			await expect(minThumb).toHaveFocus();

			await userEvent.pointer([
				{ keys: '[MouseLeft>]', target: minThumb, coords: { clientX: startX, clientY: midY } },
				{ coords: { clientX: endX, clientY: midY } },
				{ keys: '[/MouseLeft]' },
			]);

			await expect(minThumb).toHaveFocus();
			await expect(parseSliderValue(host)[0]).toBeGreaterThan(21);
		});
	},
};

export const VerticalRange: Story = {
	args: {
		variant: 'range',
		orientation: 'vertical',
		label: 'Price',
		min: 0,
		max: 100,
		step: 1,
		value: [20, 80],
		showValue: true,
	},
	render: (args) => (
		<div style={{ height: '12rem' }}>
			<RuiSlider {...args} />
		</div>
	),
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const [minThumb] = getRangeThumbs(root);

		await step('renders a vertical range track', async () => {
			await expect(host.querySelector('.rui-slider--vertical')).toBeTruthy();
		});

		await step('pointer drag moves the minimum thumb upward', async () => {
			const track = root.querySelector('.rui-slider__range-track') as HTMLElement;
			const rect = track.getBoundingClientRect();
			const midX = rect.left + rect.width / 2;
			const startY = rect.bottom - rect.height * 0.2;
			const endY = rect.top + rect.height * 0.35;

			minThumb.focus();
			await userEvent.pointer([
				{ keys: '[MouseLeft>]', target: minThumb, coords: { clientX: midX, clientY: startY } },
				{ coords: { clientX: midX, clientY: endY } },
				{ keys: '[/MouseLeft]' },
			]);

			await expect(parseSliderValue(host)[0]).toBeGreaterThan(20);
		});
	},
};

export const Customized: Story = {
	parameters: {
		radiant: {
			element: RuiSliderElement,
			cssImports: ['./slider.css', '../../../stories/fixtures/slider-custom.css'],
		},
	},
	render: () => (
		<div class="slider-shape-demo">
			<RuiSlider variant="range" min={0} max={100} value={[28, 72]} showValue valueTitle />
		</div>
	),
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		await step('styles track and thumb via slider css variables', async () => {
			const track = root.querySelector('.slider-shape-demo .rui-slider__range-track') as HTMLElement;
			const thumb = root.querySelector('.slider-shape-demo .rui-slider__thumb') as HTMLElement;

			await expect(track).toBeTruthy();
			await expect(thumb).toBeTruthy();
			await expect(track.getBoundingClientRect().height).toBeGreaterThan(thumb.getBoundingClientRect().height);
			await expect(getComputedStyle(track).borderRadius).not.toBe('');
			await expect(getComputedStyle(thumb).borderRadius).not.toBe('');
		});

		await step('exposes live value in the control title tooltip', async () => {
			const thumb = root.querySelector('.slider-shape-demo [data-thumb="min"]') as HTMLElement;
			await expect(thumb).toHaveAttribute('title');
		});
	},
};

export const RangeMinDistance: Story = {
	args: {
		variant: 'range',
		label: 'Price',
		min: 0,
		max: 100,
		step: 5,
		minDistance: 20,
		value: [30, 60],
	},
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const [minThumb] = getRangeThumbs(root);

		await step('thumbs cannot move closer than minDistance', async () => {
			minThumb.focus();
			for (let index = 0; index < 10; index += 1) {
				await userEvent.keyboard('{ArrowRight}');
			}
			await expect(parseSliderValue(host)[1] - parseSliderValue(host)[0]).toBeGreaterThanOrEqual(20);
		});
	},
};

export const FractionalStep: Story = {
	args: {
		label: 'Mix',
		min: 0,
		max: 1,
		step: 0.1,
		value: 0.2,
		showValue: true,
	},
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const thumb = getSingleThumb(root);

		await step('keeps the stored value and formats the readout', async () => {
			thumb.focus();
			await userEvent.keyboard('{ArrowRight}');
			const stored = Number(host.getAttribute('value'));
			await expect(stored).toBeCloseTo(0.3, 10);
			await expect(stored).not.toBe(0.3);
			await expect(thumb).toHaveAttribute('aria-valuenow', String(stored));
			await expect(thumb).toHaveAttribute('aria-valuetext', '0.3');
			await expect(getValueLabel(root)).toHaveTextContent('0.3');
		});
	},
};

export const ValuePrecision: Story = {
	args: {
		label: 'Mix',
		min: 0,
		max: 1,
		step: 0.001,
		value: 0.343,
		valuePrecision: 2,
		showValue: true,
	},
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		const host = root.querySelector('rui-slider') as HTMLElement;
		const thumb = getSingleThumb(root);

		await step('shows fewer fraction digits than the stored value', async () => {
			const stored = Number(host.getAttribute('value'));
			await expect(stored).toBeCloseTo(0.343, 10);
			await expect(thumb).toHaveAttribute('aria-valuenow', String(stored));
			await expect(thumb).toHaveAttribute('aria-valuetext', '0.34');
			await expect(getValueLabel(root)).toHaveTextContent('0.34');
		});
	},
};

export const AsField: Story = {
	render: () => (
		<RuiField>
			<RuiLabel>Volume</RuiLabel>
			<RuiSlider name="volume" min={0} max={100} value={50} />
			<RuiFieldDescription>Adjust playback volume from 0 to 100.</RuiFieldDescription>
			<RuiFieldError />
		</RuiField>
	),
	play: async ({ canvasElement: root, step }) => {
		if (isStaticSsrPreview(root)) return;
		await step('connects the field label to the focusable slider thumb', async () => {
			const label = root.querySelector('.rui-label') as HTMLLabelElement;
			const thumb = getSingleThumb(root);

			await expect(label).toHaveAttribute('for', thumb.id);
		});
	},
};

export const Fader: Story = {
	args: {
		orientation: 'vertical',
		label: 'Level',
		min: -60,
		max: 6,
		value: 0,
		origin: 0,
		drag: 'relative',
		showValue: true,
		marks: [-60, -24, -12, 0],
		formatValue: (value: number) => `${value} dB`,
	},
	play: async ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const thumb = canvasElement.querySelector('[data-thumb="value"]') as HTMLElement;
		await expect(thumb).toHaveAttribute('aria-valuetext', '0 dB');
		await expect(canvasElement.querySelectorAll('.rui-slider__mark')).toHaveLength(4);
	},
};
