import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiStepper, RuiStepperItem } from './stepper';

describe('RuiStepper SSR', () => {
	it('renders composed steps as an ordered list with no custom element', () => {
		const html = renderToString(
			<RuiStepper aria-label="Checkout">
				<RuiStepperItem status="complete" href="/cart">
					Cart
				</RuiStepperItem>
				<RuiStepperItem status="current">Payment</RuiStepperItem>
			</RuiStepper>,
		);

		expect(html).toMatch(/<ol[^>]*aria-label="Checkout"/);
		expect(html).toMatch(/<a[^>]*href="\/cart"/);
		expect(html.match(/aria-current="step"/g)).toHaveLength(1);
		expect(html).not.toContain('<rui-');
	});
});
