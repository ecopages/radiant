import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiLevelMeter } from './level-meter.script';

describe('RuiLevelMeter SSR', () => {
	it('renders an empty canvas sized for its channels and the name on the server', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiLevelMeter label="Master" channels={2} />),
		);

		expect(html).toContain('aria-label="Master"');
		expect(html).toContain('<canvas class="rui-level-meter__canvas"');
		expect(html).toContain('--rui-level-meter-channels: 2');
	});
});
