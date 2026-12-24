import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './stepper.css';
import { RuiStepper, type RuiStepperProps } from './stepper';

const steps = [{ label: 'Account', href: '#account' }, { label: 'Address' }, { label: 'Payment' }];

describe('RuiStepper', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(width: number, props: RuiStepperProps = {}) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(<RuiStepper steps={steps} current={1} {...props} />);
		return [...container.querySelectorAll('li')];
	}
	const tops = (items: Element[]) => new Set(items.map((item) => item.getBoundingClientRect().top)).size;

	it('puts the steps in a row, and in a column where they do not fit', () => {
		expect(tops(mount(700))).toBe(1);
		expect(tops(mount(300))).toBe(3);
		expect(tops(mount(700, { orientation: 'vertical' }))).toBe(3);
	});

	it('marks one step as current and says which are complete', () => {
		const items = mount(700);
		expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([null, 'step', null]);
		expect(items.map((item) => item.textContent)).toEqual(['AccountCompleted', 'Address', 'Payment']);
	});

	it('has no current step once all are complete', () => {
		const items = mount(700, { current: 3, completeText: 'Fatto' });
		expect(items.some((item) => item.hasAttribute('aria-current'))).toBe(false);
		expect(items[2].textContent).toBe('PaymentFatto');
	});
});
