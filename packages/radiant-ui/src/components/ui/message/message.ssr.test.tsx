import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiMessage, RuiMessageBubble, RuiMessageMarker } from './message';

describe('RuiMessage SSR', () => {
	it('marks an own message, and one that is still being written', () => {
		const own = renderToString(<RuiMessage own>Hi</RuiMessage>);
		expect(own).toMatch(/<li[^>]*data-own/);
		expect(own).not.toContain('aria-busy');

		const streaming = renderToString(<RuiMessage streaming>Hel</RuiMessage>);
		expect(streaming).toContain('aria-busy="true"');
		expect(streaming).not.toContain('data-own');
	});

	it('marks the text a conversation reads out', () => {
		expect(renderToString(<RuiMessageBubble variant="plain">Hi</RuiMessageBubble>)).toMatch(
			/class="rui-message__bubble rui-message__bubble--plain"[^>]*data-message-text/,
		);
	});

	it('keeps a marker a list item, so the list around it stays valid', () => {
		expect(renderToString(<RuiMessageMarker highlight>New messages</RuiMessageMarker>)).toMatch(
			/^<li[^>]*rui-message-marker--highlight[^>]*><span>New messages<\/span><\/li>$/,
		);
	});
});
