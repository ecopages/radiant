import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiKnob } from './knob';
import { RuiKnobControl, RuiKnobLabel, RuiKnobValue } from './knob-parts';

describe('RuiKnob SSR', () => {
	it('seeds the value readout and progress arc before hydration', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiKnob value={50} min={0} max={100} />),
		);

		expect(html).toContain('>50</span>');
		expect(html).toContain('aria-valuenow="50"');
		expect(html).toContain('value="50"');
		expect(html).toContain('stroke-dasharray');
	});

	it('writes the text of formatValue and a named scale on the server', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiKnob value={632} min={20} max={20_000} scale="log" formatValue={(value) => `${value} Hz`} />,
			),
		);

		expect(html).toContain('aria-valuetext="632 Hz"');
		expect(html).toContain('>632 Hz</span>');
		expect(html).toContain('scale="log"');
		expect(html).toContain('data-rui-formatted');
	});

	it('writes composed parts in their order on the server', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiKnob label="Cutoff" value={50} formatValue={(value) => `${value} Hz`}>
					<RuiKnobControl indicator />
					<RuiKnobLabel />
					<RuiKnobValue />
				</RuiKnob>,
			),
		);

		expect(html).toMatch(/data-ref="indicator".*<\/button>.*>Cutoff<\/span>.*data-ref="value"[^>]*>50 Hz</s);
		expect(html).not.toContain('[object Object]');
	});
});
