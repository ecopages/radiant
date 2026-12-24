import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../../styles/radiant-ui.css';
import '../disclosure/disclosure.css';
import './details.css';
import { RuiDetails, RuiDetailsPanel, RuiDetailsSummary } from './details';

describe('RuiDetails', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(name?: string) {
		const page = document.createElement('div');
		document.body.append(page);
		createRoot(page).render(
			<>
				<RuiDetails name={name} open>
					<RuiDetailsSummary>First</RuiDetailsSummary>
					<RuiDetailsPanel>One.</RuiDetailsPanel>
				</RuiDetails>
				<RuiDetails name={name}>
					<RuiDetailsSummary>Second</RuiDetailsSummary>
					<RuiDetailsPanel>Two.</RuiDetailsPanel>
				</RuiDetails>
			</>,
		);
		const [first, second] = page.querySelectorAll('details');
		return { first, second };
	}

	it('opens from the keyboard and turns its indicator', async () => {
		const { second } = mount();
		const summary = second.querySelector('summary')!;
		const icon = second.querySelector('.rui-disclosure__icon')!;
		expect(getComputedStyle(summary).listStyleType).toBe('none');
		expect(getComputedStyle(icon).transform).toBe('none');

		summary.focus();
		await userEvent.keyboard('{Enter}');

		expect(second.open).toBe(true);
		await expect.poll(() => getComputedStyle(icon).transform).toContain('matrix(-1');
	});

	it('closes the open one of a shared name when another opens', async () => {
		const { first, second } = mount('faq');

		await userEvent.click(second.querySelector('summary')!);

		expect([first.open, second.open]).toEqual([false, true]);
	});
});
