import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiComposer } from './composer';

describe('RuiComposer SSR', () => {
	it('renders a native form that sends without the script', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiComposer label="Message" action="/messages" value="Hi" />),
		);

		expect(html).toMatch(/<form[^>]*action="\/messages"[^>]*method="post"/);
		expect(html).toMatch(/<textarea[^>]*name="message"[^>]*>Hi<\/textarea>/);
		expect(html).toMatch(/<button[^>]*type="submit"/);
		expect(html).not.toMatch(/<button[^>]*type="submit"[^>]*(disabled| hidden)/);
	});

	it('renders the state it starts in', () => {
		const streaming = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiComposer label="Message" status="streaming" />),
		);
		const send = streaming.match(/<button[^>]*data-ref="send"[^>]*>/)![0];
		expect(send).toContain(' hidden');
		expect(send).not.toContain('aria-disabled');

		const failed = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiComposer label="Message" status="error" error="No connection." />),
		);
		expect(failed).toMatch(/role="alert"[^>]*>No connection\.</);
	});
});
