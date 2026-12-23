import type { JsxRenderable } from '@ecopages/jsx';
import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import './one-time-code.css';
import { RuiField } from '../field';
import { RuiLabel } from '../label';
import { RuiForm } from '../form';
import { RuiOneTimeCode } from './one-time-code';

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe('RuiOneTimeCode', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(view: JsxRenderable) {
		const container = document.createElement('div');
		container.style.cssText = '--space-2: 8px; --font-mono: monospace; --text-xl: 20px';
		document.body.append(container);
		createRoot(container).render(view);
		await settle();
		const input = container.querySelector('input')!;
		const complete = vi.fn();
		container.addEventListener('rui-complete', (event) => complete((event as CustomEvent).detail.value));
		return { container, input, complete };
	}

	/** Pastes as the browser does, through a real copy, so `beforeinput` and `maxlength` run. */
	async function paste(input: HTMLInputElement, text: string) {
		const source = document.createElement('textarea');
		source.value = text;
		document.body.append(source);
		source.select();
		await userEvent.copy();
		source.remove();
		input.focus();
		await userEvent.paste();
	}

	it('takes typed digits, leaves out the rest and says when the code is complete', async () => {
		const { input, complete } = await mount(<RuiOneTimeCode name="code" length={4} />);
		input.focus();
		await userEvent.keyboard('1a2-3');
		expect(input.value).toBe('123');
		expect(input.validity.valid).toBe(false);
		expect(complete).not.toHaveBeenCalled();

		await userEvent.keyboard('45');
		expect(input.value).toBe('1234');
		expect(input.validity.valid).toBe(true);
		expect(complete.mock.calls).toEqual([['1234']]);
	});

	it.each(['123456', '123 456', 'Your code: 123-456'])('takes the pasted text %s whole', async (text) => {
		const { input, complete } = await mount(<RuiOneTimeCode name="code" />);
		const events: string[] = [];
		input.addEventListener('input', () => events.push(input.value));
		await paste(input, text);

		expect(input.value).toBe('123456');
		expect(events).toEqual(['123456']);
		expect(complete.mock.calls).toEqual([['123456']]);
	});

	it('says nothing when a paste into a full code changes nothing', async () => {
		const { input, complete } = await mount(<RuiOneTimeCode name="code" />);
		await paste(input, '123456');
		const changed = vi.fn();
		input.addEventListener('input', changed);
		await paste(input, '123 456');
		expect(input.value).toBe('123456');
		expect(changed).not.toHaveBeenCalled();
		expect(complete).toHaveBeenCalledTimes(1);
	});

	it('cleans the text of an input method once it is final', async () => {
		const { input, complete } = await mount(<RuiOneTimeCode name="code" length={4} />);
		input.focus();
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		input.value = '\uff11\uff12\uff13\uff14';
		input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
		expect(complete).not.toHaveBeenCalled();

		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
		expect(input.value).toBe('1234');
		expect(input.validity.valid).toBe(true);
		expect(complete.mock.calls).toEqual([['1234']]);
	});

	it('takes a code the browser fills in, which fires input alone', async () => {
		const { input, complete } = await mount(<RuiOneTimeCode name="code" />);
		expect(input.autocomplete).toBe('one-time-code');
		input.value = '654321';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		expect(complete.mock.calls).toEqual([['654321']]);
	});

	it('takes letters when the code has them', async () => {
		const { input } = await mount(<RuiOneTimeCode name="code" characters="letters-and-digits" />);
		await paste(input, 'ab3-x9z');
		expect(input.value).toBe('ab3x9z');
		expect(input.validity.valid).toBe(true);
	});

	it('marks the cell of the next character while it has focus', async () => {
		const { container, input } = await mount(<RuiOneTimeCode name="code" length={4} />);
		const active = () =>
			[...container.querySelectorAll('[data-code-cell]')].findIndex((cell) => cell.hasAttribute('data-active'));
		expect(active()).toBe(-1);

		input.focus();
		await userEvent.keyboard('12');
		await expect.poll(active).toBe(2);
		await userEvent.keyboard('{ArrowLeft}');
		await expect.poll(active).toBe(1);
		await userEvent.keyboard('{End}34');
		await expect.poll(active).toBe(3);
		input.blur();
		expect(active()).toBe(-1);
	});

	it('keeps each character in its cell and never scrolls the text', async () => {
		const { container, input } = await mount(<RuiOneTimeCode name="code" />);
		input.focus();
		await userEvent.keyboard('123456');
		const { width } = container.querySelector('.rui-one-time-code')!.getBoundingClientRect();
		const style = getComputedStyle(input);
		const canvas = document.createElement('canvas').getContext('2d')!;
		canvas.font = `${style.fontSize} ${style.fontFamily}`;
		const step = canvas.measureText('0').width + Number.parseFloat(style.letterSpacing);

		expect(width).toBe(44 * 6 + 8 * 5);
		expect(step).toBeCloseTo(52, 0);
		expect(input.scrollLeft).toBe(0);
		expect(input.scrollWidth).toBe(input.clientWidth);
	});

	it('is one control of a field: labelled, required and submitted', async () => {
		const submitted = vi.fn();
		const { container, input } = await mount(
			<RuiForm onSubmit={submitted}>
				<RuiField>
					<RuiLabel>Code</RuiLabel>
					<RuiOneTimeCode name="code" required />
				</RuiField>
				<button type="submit">Send</button>
			</RuiForm>,
		);
		expect([...input.labels!].map((label) => label.textContent!.trim())).toContain('Code');
		const send = container.querySelector<HTMLElement>('button[type="submit"]')!;

		await userEvent.click(send);
		await vi.waitFor(() => expect(input.getAttribute('aria-invalid')).toBe('true'));
		await paste(input, '123 456');
		await userEvent.click(send);
		await vi.waitFor(() => expect(submitted).toHaveBeenCalledOnce());
		expect(submitted.mock.calls[0][0]).toEqual({ code: '123456' });
	});
});
