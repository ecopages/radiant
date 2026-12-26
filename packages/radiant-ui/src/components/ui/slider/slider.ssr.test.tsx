import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiSlider } from './slider';

describe('RuiSlider SSR', () => {
	it('seeds the value readout, fill, and thumb before hydration', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiSlider value={50} min={0} max={100} showValue />),
		);

		expect(html).toContain('>50</span>');
		expect(html).toContain('--rui-slider-fill-size: 50%');
		expect(html).toContain('--rui-slider-value: 50%');
		expect(html).toContain('aria-valuenow="50"');
		expect(html).toContain('value="50"');
	});

	it('seeds a range readout and fill between thumbs', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiSlider variant="range" value={[25, 75]} min={0} max={100} showValue />),
		);

		expect(html).toContain('>25 – 75</span>');
		expect(html).toContain('--rui-slider-fill-start: 25%');
		expect(html).toContain('--rui-slider-fill-size: 50%');
	});

	it('writes the text of formatValue to the thumb, readout and marks on the server', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiSlider value={0} min={-10} showValue marks={[-10, 0]} formatValue={(value) => `${value} dB`} />,
			),
		);

		expect(html).toContain('aria-valuetext="0 dB"');
		expect(html).toContain('>0 dB</span>');
		expect(html).toContain('>-10 dB</span>');
	});
});
