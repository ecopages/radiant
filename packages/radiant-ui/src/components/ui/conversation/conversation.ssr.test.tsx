import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiMessage } from '../message';
import { RuiConversation } from './conversation';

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
		expect(html).toMatch(/<button[^>]*hidden[^>]*>Jump to latest<\/button>/);
	});
});
