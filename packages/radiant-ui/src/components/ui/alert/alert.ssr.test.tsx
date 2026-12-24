import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiAlert } from './alert';
import { RuiAlertSurface } from './view';

describe('RuiAlert SSR', () => {
	it('keeps host globals on the inner semantic surface', () => {
		const html = renderToString(
			<RuiAlert id="status-alert" title="Status" data-state="open">
				Status message
			</RuiAlert>,
		);

		expect(html).toContain('id="status-alert"');
		expect(html).toContain('title="Status"');
		expect(html).toContain('data-state="open"');
		expect(html).toMatch(/<div[^>]*role="alert"/);
		expect(html).not.toMatch(/<rui-alert[^>]*id="status-alert"/);
	});
});

describe('RuiAlertSurface SSR', () => {
	it('draws the surface with no element or dismiss control, and lets the role be a status', () => {
		const html = renderToString(
			<RuiAlertSurface variant="success" role="status">
				Saved
			</RuiAlertSurface>,
		);

		expect(html).toMatch(/^<div class="rui-alert rui-alert--success rui-alert--inline" role="status"/);
		expect(html).not.toMatch(/<rui-|<button/);
		expect(renderToString(<RuiAlertSurface>No</RuiAlertSurface>)).toContain('role="alert"');
	});
});
