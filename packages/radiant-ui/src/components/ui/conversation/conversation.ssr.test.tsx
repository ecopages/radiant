import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiMessage } from '../message';
import { RuiConversation, RuiConversationJump, RuiConversationMessages, RuiConversationScroller } from './conversation';

describe('RuiConversation SSR', () => {
	it('renders a named log that scrolls by keyboard, with the button hidden', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiConversation label="Support">
					<RuiMessage>Hi</RuiMessage>
				</RuiConversation>,
			),
		);

		expect(html).toMatch(/<div[^>]*role="log"[^>]*aria-label="Support"[^>]*tabindex="0"/);
		expect(html).toMatch(/<ol[^>]*role="list"[^>]*>.*<li/s);
		expect(html).toMatch(/<button[^>]*data-ref="jump"[^>]*hidden/);
	});

	it('renders the same markup from the props and from the parts', () => {
		const preset = renderToString(
			<RuiConversation label="Support" skipOffscreen>
				<RuiMessage>Hi</RuiMessage>
			</RuiConversation>,
		);
		const composed = renderToString(
			<RuiConversation>
				<RuiConversationScroller label="Support">
					<RuiConversationMessages skipOffscreen>
						<RuiMessage>Hi</RuiMessage>
					</RuiConversationMessages>
				</RuiConversationScroller>
				<RuiConversationJump />
			</RuiConversation>,
		);
		expect(composed).toBe(preset);
	});
});
