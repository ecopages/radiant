import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import {
	RuiComposer,
	RuiComposerAttachments,
	RuiComposerFooter,
	RuiComposerInput,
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
				<RuiComposerInput label="Message" placeholder="Write" value="Hi" />
				<RuiComposerFooter>
					<RuiComposerTools>Add</RuiComposerTools>
					<RuiComposerSend />
					<RuiComposerStop />
				</RuiComposerFooter>
			</RuiComposer>,
		);
		expect(composed).toBe(preset);
	});

	it('names the text field without the script or the server bridge', () => {
		const preset = renderToString(<RuiComposer label="Message" name="body" />);
		expect(preset).toMatch(/<textarea[^>]*name="body"/);
		const composed = renderToString(
			<RuiComposer>
				<RuiComposerInput label="Message" name="body" />
			</RuiComposer>,
		);
		expect(composed).toMatch(/<textarea[^>]*name="body"/);
	});

	it('leaves the send button usable without the script while the app is busy', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiComposer label="Message" status="sending" />),
		);
		expect(html).toMatch(/<button[^>]*data-ref="send"/);
		expect(html).not.toMatch(/<button[^>]*(disabled| hidden)/);
	});

	it('draws only the parts it is given, also when there are none', () => {
		expect(renderToString(<RuiComposer>{null}</RuiComposer>)).not.toContain('<textarea');
	});

	it('keeps the stop button from sending the form', () => {
		const props = { type: 'submit' } as object;
		expect(renderToString(<RuiComposerStop {...props} />)).toMatch(/type="button"/);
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
