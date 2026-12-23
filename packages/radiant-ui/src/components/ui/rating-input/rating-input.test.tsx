import { createRoot } from '@ecopages/jsx/client';
import type { JsxRenderable } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import './rating-input.css';
import { RuiField } from '../field';
import { RuiForm } from '../form';
import { RuiRatingInput } from './rating-input';

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe('RuiRatingInput', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(view: JsxRenderable) {
		const container = document.createElement('div');
		container.style.cssText = '--rui-rating-empty-color: rgb(1, 1, 1); --duration-fast: 0ms';
		document.body.append(container);
		createRoot(container).render(view);
		await settle();
		return container;
	}
	const radios = (root: Element) => [...root.querySelectorAll('input')];
	const filled = (root: Element) =>
		[...root.querySelectorAll('.rui-rating-input__option')].filter(
			(star) => getComputedStyle(star, '::before').backgroundColor === 'rgb(9, 9, 9)',
		).length;
	const colored = { style: '--rui-rating-color: rgb(9, 9, 9)' };

	it('submits the chosen number with a native form', async () => {
		const root = await mount(
			<form>
				<RuiRatingInput name="score" value={2} label="Score" />
			</form>,
		);
		const read = () => new FormData(root.querySelector('form')!).get('score');
		expect(read()).toBe('2');

		await userEvent.click(radios(root)[3].closest('label')!);
		expect(read()).toBe('4');

		await userEvent.keyboard('{ArrowRight}');
		expect(read()).toBe('5');
	});

	it('fills the stars up to the chosen one', async () => {
		const root = await mount(<RuiRatingInput name="score" value={3} label="Score" />);
		root.querySelector<HTMLElement>('.rui-rating-input')!.style.cssText = colored.style;

		expect(filled(root)).toBe(3);
		radios(root)[0].click();
		expect(filled(root)).toBe(1);
	});

	it('names every star, in the language of the page', async () => {
		const root = await mount(
			<RuiRatingInput name="score" label="Voto" max={3} optionLabel={(rating) => `${rating} su 3`} />,
		);
		expect(radios(root).map((radio) => radio.labels![0].textContent)).toEqual(['1 su 3', '2 su 3', '3 su 3']);
	});

	it('gives its value to a Radiant form, and shows the required error on the group', async () => {
		const submitted = vi.fn();
		const root = await mount(
			<RuiForm onSubmit={submitted}>
				<RuiField rules={{ required: 'Pick a score' }}>
					<RuiRatingInput name="score" label="Score" />
				</RuiField>
				<button type="submit">Send</button>
			</RuiForm>,
		);
		const send = async () => {
			root.querySelector('button')!.click();
			await settle();
		};
		await send();
		expect(submitted).not.toHaveBeenCalled();
		expect(root.querySelector('[role="radiogroup"]')!.getAttribute('aria-invalid')).toBe('true');

		radios(root)[3].click();
		await send();
		expect(submitted.mock.calls[0][0]).toEqual({ score: '4' });
	});
});
