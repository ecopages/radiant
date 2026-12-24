import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../../styles/radiant-ui.css';
import './button.css';
import { RuiButton } from './button';

describe('RuiButton', () => {
	afterEach(() => document.body.replaceChildren());

	it('looks disabled with aria-disabled, and keeps its place in the tab order', async () => {
		const page = document.createElement('div');
		document.body.append(page);
		createRoot(page).render(
			<>
				<RuiButton aria-disabled="true">Previous</RuiButton>
				<RuiButton disabled>Next</RuiButton>
				<RuiButton>Last</RuiButton>
			</>,
		);
		const [held, disabled, enabled] = page.querySelectorAll('button');

		expect(getComputedStyle(held).opacity).toBe(getComputedStyle(disabled).opacity);
		expect(getComputedStyle(held).opacity).not.toBe(getComputedStyle(enabled).opacity);
		expect(getComputedStyle(held).cursor).toBe('not-allowed');
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(held);
	});
});
