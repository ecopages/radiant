import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import {
	RuiComposer,
	RuiComposerAttachments,
	RuiComposerBar,
	RuiComposerField,
	RuiComposerSend,
	RuiComposerStop,
	RuiComposerTools,
} from './composer';

describe('RuiComposer SSR', () => {
	it('renders a native form that sends without the script', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiComposer label="Message" action="/messages" value="Hi" />),
		);

		expect(html).toMatch(/<form[^>]*action="\/messages"[^>]*method="post"/);
		expect(html).toMatch(/<textarea[^>]*name="message"[^>]*>Hi<\/textarea>/);
		expect(html).toMatch(/<button[^>]*type="submit"/);
		expect(html).not.toMatch(/<button[^>]*(disabled| hidden)/);
	});

	it('renders the error it starts with', () => {
		const failed = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiComposer label="Message" status="error" error="No connection." />),
		);
		expect(failed).toMatch(/role="alert"[^>]*>No connection\.</);
	});

	it('renders the same markup from the props and from the parts', () => {
		const preset = renderToString(
			<RuiComposer label="Message" placeholder="Write" value="Hi" attachments="schedule.pdf" tools="Add" />,
		);
		const composed = renderToString(
			<RuiComposer>
				<RuiComposerAttachments>schedule.pdf</RuiComposerAttachments>
				<RuiComposerField label="Message" placeholder="Write" value="Hi" />
				<RuiComposerBar>
					<RuiComposerTools>Add</RuiComposerTools>
					<RuiComposerSend />
					<RuiComposerStop />
				</RuiComposerBar>
			</RuiComposer>,
		);
		expect(composed).toBe(preset);
	});

	it('names the text field after the composer in the composed form', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiComposer name="body">
					<RuiComposerField label="Message" />
				</RuiComposer>,
			),
		);
		expect(html).toMatch(/<textarea[^>]*name="body"/);
		expect(html).not.toContain('name="message"');
	});

	it('takes another icon and name for the buttons', () => {
		const html = renderToString(
			<RuiComposer>
				<RuiComposerSend aria-label="Senden">Go</RuiComposerSend>
				<RuiComposerStop aria={{ label: 'Halt' }} variant="outline" />
			</RuiComposer>,
		);
		expect(html).toMatch(/<button[^>]*aria-label="Senden"[^>]*>Go<\/button>/);
		expect(html).toMatch(/<button[^>]*aria-label="Halt"/);
	});
});
