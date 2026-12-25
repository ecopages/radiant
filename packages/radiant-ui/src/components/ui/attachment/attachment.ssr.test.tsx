import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import {
	RuiAttachment,
	RuiAttachmentActions,
	RuiAttachmentContent,
	RuiAttachmentDescription,
	RuiAttachmentGroup,
	RuiAttachmentMedia,
	RuiAttachmentRemove,
	RuiAttachmentRetry,
	RuiAttachmentStop,
	RuiAttachmentTitle,
	RuiAttachmentTrigger,
} from './attachment';

describe('RuiAttachment SSR', () => {
	it('leaves out the parts it does not have, and links its name when it has an address', () => {
		const bare = renderToString(<RuiAttachment name="plan.pdf" />);
		expect(bare).not.toMatch(/__media|__description|__actions|__state|<a|data-state/);

		const linked = renderToString(<RuiAttachment name="plan.pdf" description="2 MB" href="/plan.pdf" />);
		expect(linked).toMatch(/<a[^>]*href="\/plan.pdf"[^>]*>plan.pdf<\/a>/);
		expect(linked).toContain('2 MB');
	});

	it('renders the same markup from the props and from the parts', () => {
		const preset = renderToString(
			<RuiAttachment
				name="plan.pdf"
				media="icon"
				description="2 MB"
				href="/plan.pdf"
				actions="Remove"
				state="error"
				stateText="Too slow."
			/>,
		);
		const composed = renderToString(
			<RuiAttachment name="plan.pdf" state="error" stateText="Too slow.">
				<RuiAttachmentMedia>icon</RuiAttachmentMedia>
				<RuiAttachmentContent>
					<RuiAttachmentTitle>
						<RuiAttachmentTrigger href="/plan.pdf">plan.pdf</RuiAttachmentTrigger>
					</RuiAttachmentTitle>
					<RuiAttachmentDescription>2 MB</RuiAttachmentDescription>
				</RuiAttachmentContent>
				<RuiAttachmentActions>Remove</RuiAttachmentActions>
			</RuiAttachment>,
		);
		expect(composed).toBe(preset);
	});

	it.each([
		['waiting', 'Waiting'],
		['stopped', 'Stopped'],
		['error', 'Not uploaded'],
		['done', 'Uploaded'],
	] as const)('says %s in words', (state, text) => {
		expect(renderToString(<RuiAttachment name="plan.pdf" state={state} />)).toContain(text);
	});

	it.each(['plain', 'hydrate'] as const)('marks an outcome as part of the page in %s mode', async (mode) => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiAttachment name="plan.pdf" state="error" />, { mode }),
		);
		expect(html).toMatch(/<rui-attachment-outcome[^>]* data-server/);
		expect(html).not.toMatch(/role="status"|aria-live/);
		await expect(html).toMatchFileSnapshot(`./__snapshots__/attachment.hydration/${mode}.html`);
	});

	it('writes a file name as text', () => {
		const html = renderToString(<RuiAttachment name="<img src=x onerror=alert(1)>.png" state="done" />);
		expect(html).not.toContain('<img');
	});

	it('is a list item in a group', () => {
		expect(
			renderToString(
				<RuiAttachmentGroup>
					<RuiAttachment as="li" name="plan.pdf" />
				</RuiAttachmentGroup>,
			),
		).toMatch(/^<ul[^>]*role="list"[^>]*><li/);
	});

	it('draws only the parts it is given, also when there are none', () => {
		expect(renderToString(<RuiAttachment name="plan.pdf">{null}</RuiAttachment>)).not.toContain('__title');
	});

	it.each([
		['stop', RuiAttachmentStop, '<svg'],
		['retry', RuiAttachmentRetry, 'Try again'],
		['remove', RuiAttachmentRemove, '<svg'],
	])('names its %s button, which sends no form and can hold something else', (_, Part, content) => {
		const html = renderToString(<Part label="Name of plan.pdf" />);
		expect(html).toMatch(/^<button[^>]*type="button"/);
		expect(html).toContain('aria-label="Name of plan.pdf"');
		expect(html).toContain(content);

		const own = renderToString(<Part label="Name of plan.pdf">Own</Part>);
		expect(own).toContain('Own');
		expect(own).not.toContain(content);
	});

	it('keeps a button that opens it from sending the form', () => {
		const props = { type: 'submit' } as object;
		expect(renderToString(<RuiAttachmentTrigger {...props}>plan.pdf</RuiAttachmentTrigger>)).toContain(
			'type="button"',
		);
	});
});
