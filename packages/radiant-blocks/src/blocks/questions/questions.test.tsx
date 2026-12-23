import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { RbQuestions } from './questions';

describe('RbQuestions', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(exclusiveName?: string) {
		const page = document.createElement('div');
		document.body.append(page);
		createRoot(page).render(
			<RbQuestions
				exclusiveName={exclusiveName}
				questions={[
					{ question: 'First?', answer: 'Yes.', open: true },
					{ question: 'Second?', answer: 'No.' },
				]}
			/>,
		);
		const summaries = page.querySelectorAll('summary');
		return { press: (index: number) => summaries[index].click(), states: () => states(page) };
	}

	const states = (page: Element) => Array.from(page.querySelectorAll('details'), ({ open }) => open);

	it('starts with the answer it is told to open, and opens and closes on a press', () => {
		const { press, states } = mount();
		expect(states()).toEqual([true, false]);
		press(1);
		expect(states()).toEqual([true, true]);
		press(0);
		expect(states()).toEqual([false, true]);
	});

	it('closes the open answer when another opens, in an exclusive group', () => {
		const { press, states } = mount('faq');
		press(1);
		expect(states()).toEqual([false, true]);
	});

	it('renders nothing without questions', () => {
		const page = document.createElement('div');
		createRoot(page).render(<RbQuestions questions={[]} title="Questions" />);
		expect(page.childElementCount).toBe(0);
	});
});
