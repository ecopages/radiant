import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiOneTimeCode } from './one-time-code';
import { RuiOneTimeCodeInput } from './view';

describe('RuiOneTimeCode SSR', () => {
	it('renders one input that works before the script, with its cells hidden', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<RuiOneTimeCode name="code" length={4} value="12" aria-label="Code" />),
		);

		expect(html.match(/<input/g)).toHaveLength(1);
		expect(html).toMatch(/<input[^>]*autocomplete="one-time-code"/);
		expect(html).toMatch(/<input[^>]*maxlength="4"/);
		expect(html).toMatch(/<input[^>]*pattern="\[0-9\]\{4\}"/);
		expect(html).toMatch(/<input[^>]*value="12"/);
		expect(html.match(/data-code-cell/g)).toHaveLength(4);
	});
});

describe('RuiOneTimeCodeInput SSR', () => {
	it('renders the same field with no element around it', () => {
		const html = renderToString(<RuiOneTimeCodeInput name="code" />);

		expect(html).toMatch(/^<span class="rui-one-time-code"/);
		expect(html).toMatch(/<input[^>]*autocomplete="one-time-code"/);
		expect(html.match(/data-code-cell/g)).toHaveLength(6);
		expect(html).not.toContain('<rui-');
	});
});
