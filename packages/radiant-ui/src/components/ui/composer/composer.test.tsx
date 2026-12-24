import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import './composer.css';
import { RuiComposer, type RuiComposerViewProps } from './composer';

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe('RuiComposer', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(props: Partial<RuiComposerViewProps> = {}) {
		const container = document.createElement('div');
		document.body.append(container);
		const sent = vi.fn();
		container.addEventListener('submit', (event) => {
			event.preventDefault();
			sent(new FormData(event.target as HTMLFormElement).get('message'));
		});
		createRoot(container).render(<RuiComposer label="Message" {...props} />);
		await settle();
		const host = container.querySelector('rui-composer')!;
		return {
			container,
			host,
			sent,
			form: host.querySelector('form')!,
			field: host.querySelector('textarea')!,
			send: host.querySelector<HTMLButtonElement>('[aria-label="Send"]')!,
			stop: host.querySelector<HTMLButtonElement>('[aria-label="Stop"]')!,
			alert: host.querySelector('[role="alert"]')!,
		};
	}

	it('sends on Enter and adds a line on Shift+Enter', async () => {
		const { field, sent } = await mount();
		await userEvent.click(field);
		await userEvent.keyboard('One{Shift>}{Enter}{/Shift}two');
		expect(field.value).toBe('One\ntwo');
		expect(sent).not.toHaveBeenCalled();

		await userEvent.keyboard('{Enter}');
		expect(sent.mock.calls).toEqual([['One\ntwo']]);
		expect(field.value).toBe('One\ntwo');
	});

	it.each([
		['during a composition', { isComposing: true }],
		['that ends a composition in Safari', { keyCode: 229 }],
	])('leaves an Enter %s to the input method', async (_, init) => {
		const { field, sent } = await mount({ value: 'にほん' });
		const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init });
		field.dispatchEvent(enter);
		expect(enter.defaultPrevented).toBe(false);
		expect(sent).not.toHaveBeenCalled();
	});

	it('holds back a send with no text, unless the app allows it', async () => {
		const { host, field, form, send, sent } = await mount();
		expect(send.getAttribute('aria-disabled')).toBe('true');
		await userEvent.click(field);
		await userEvent.keyboard('  {Enter}');
		form.requestSubmit();
		expect(sent).not.toHaveBeenCalled();

		host.allowEmpty = true;
		await settle();
		expect(send.getAttribute('aria-disabled')).toBe('false');
		await userEvent.click(send);
		expect(sent).toHaveBeenCalledOnce();
	});

	it('follows a reset: empty again, with nothing to send', async () => {
		const { field, form, send } = await mount();
		await userEvent.fill(field, 'Hello');
		expect(send.getAttribute('aria-disabled')).toBe('false');
		form.reset();
		await settle();
		expect(send.getAttribute('aria-disabled')).toBe('true');
	});

	it('holds back another send while one is on its way, and keeps the field open to write in', async () => {
		const { host, field, send, sent } = await mount({ value: 'Next' });
		host.status = 'sending';
		await settle();
		await userEvent.click(field);
		await userEvent.keyboard('{End}!{Enter}');
		expect(field.value).toBe('Next!');
		expect(send.getAttribute('aria-disabled')).toBe('true');
		expect(sent).not.toHaveBeenCalled();
	});

	it('swaps send for stop while the reply streams, and focus goes along', async () => {
		const { host, send, stop } = await mount({ value: 'Next' });
		const stopped = vi.fn();
		host.addEventListener('rui-stop', stopped);
		send.focus();

		host.status = 'streaming';
		await settle();
		expect([send.hidden, stop.hidden]).toEqual([true, false]);
		expect(document.activeElement).toBe(stop);
		await userEvent.click(stop);
		expect(stopped).toHaveBeenCalledOnce();

		host.status = 'ready';
		await settle();
		expect([send.hidden, stop.hidden]).toEqual([false, true]);
		expect(document.activeElement).toBe(send);
	});

	it('shows why a send failed, keeps the text, and sends again', async () => {
		const { host, field, alert, sent } = await mount({ value: 'Hello' });
		host.error = 'No connection.';
		await settle();
		expect(alert.textContent).toBe('');

		host.status = 'error';
		await settle();
		expect(alert.textContent).toBe('No connection.');
		await userEvent.click(field);
		await userEvent.keyboard('{Enter}');
		expect(sent.mock.calls).toEqual([['Hello']]);

		host.status = 'ready';
		await settle();
		expect(alert.textContent).toBe('');
	});

	it('grows with its text up to a limit', async () => {
		const { host, field } = await mount();
		host.style.setProperty('--rui-composer-max-height', '100px');
		const empty = field.offsetHeight;
		await userEvent.fill(field, 'a\nb\nc\nd');
		expect(field.offsetHeight).toBeGreaterThan(empty);
		await userEvent.fill(field, 'line\n'.repeat(40));
		expect(field.offsetHeight).toBe(100);
	});

	it('takes an editor in place of the text field', async () => {
		const { host, send, sent } = await mount({
			field: (
				<div
					on:input={(event: InputEvent) => {
						const editor = event.currentTarget as HTMLElement;
						editor.querySelector('input')!.value = editor.textContent ?? '';
					}}
				>
					<div contenteditable="true" role="textbox" aria-label="Message" data-composer-field />
					<input type="hidden" name="message" />
				</div>
			),
		});
		await userEvent.click(host.querySelector('[contenteditable]')!);
		await userEvent.keyboard('Bold');
		expect(send.getAttribute('aria-disabled')).toBe('false');
		await userEvent.keyboard('{Enter}');
		expect(sent.mock.calls).toEqual([['Bold']]);
		expect(host.querySelector('textarea')).toBeNull();
	});
});
