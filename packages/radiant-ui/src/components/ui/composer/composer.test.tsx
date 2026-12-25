import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import './composer.css';
import {
	RuiComposer,
	RuiComposerFooter,
	RuiComposerInput,
	RuiComposerSend,
	RuiComposerStop,
	type RuiComposerPresetProps,
} from './composer';
import type { RuiComposerProps, RuiComposerStatus } from './composer.script';

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe('RuiComposer', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(props: Partial<RuiComposerPresetProps> & RuiComposerProps = {}) {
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

	it('swaps send for stop while the reply streams, and moves focus from either to the field', async () => {
		const { host, field, send, stop } = await mount({ value: 'Next' });
		const stopped = vi.fn();
		host.addEventListener('rui-stop', stopped);
		send.focus();

		host.status = 'streaming';
		await settle();
		expect([send.hidden, stop.hidden]).toEqual([true, false]);
		expect(document.activeElement).toBe(field);
		stop.focus();
		await userEvent.click(stop);
		expect(stopped).toHaveBeenCalledOnce();

		host.status = 'ready';
		await settle();
		expect([send.hidden, stop.hidden]).toEqual([false, true]);
		expect(document.activeElement).toBe(field);
	});

	it('moves focus to the field inside a shadow root too', async () => {
		const { container, host, field, send } = await mount({ value: 'Next' });
		const shadow = document.createElement('div').attachShadow({ mode: 'open' });
		container.append(shadow.host);
		shadow.append(host);
		await settle();
		send.focus();
		host.status = 'streaming';
		await settle();
		expect(shadow.activeElement).toBe(field);
	});

	it('offers to stop from the moment of sending, before the reply has a first word', async () => {
		const { host, send, stop } = await mount({ value: 'Next', status: 'sending' });
		const stopped = vi.fn();
		host.addEventListener('rui-stop', stopped);
		expect([send.hidden, stop.hidden]).toEqual([true, false]);
		expect(stop.hasAttribute('data-busy')).toBe(true);
		await userEvent.click(stop);
		expect(stopped).toHaveBeenCalledOnce();

		host.status = 'streaming';
		await settle();
		expect(stop.hidden).toBe(false);
		expect(stop.hasAttribute('data-busy')).toBe(false);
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
			input: (
				<div
					on:input={(event: InputEvent) => {
						const editor = event.currentTarget as HTMLElement;
						editor.querySelector('input')!.value = editor.textContent ?? '';
					}}
				>
					<div contenteditable="true" role="textbox" aria-label="Message" data-composer-input />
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

	describe('in an app that renders again with each status', () => {
		async function chat({ value = 'Hello' }: { value?: string } = {}) {
			const container = document.createElement('div');
			document.body.append(container);
			const root = createRoot(container);
			const sent = vi.fn();
			const stopped = vi.fn();
			const render = (status: RuiComposerStatus) =>
				root.render(
					<RuiComposer
						label="Message"
						value={value}
						status={status}
						on:submit={(event: SubmitEvent) => {
							event.preventDefault();
							sent(new FormData(event.target as HTMLFormElement).get('message'));
							(event.target as HTMLFormElement).reset();
							render('sending');
						}}
						on:rui-stop={() => {
							stopped();
							render('ready');
						}}
					/>,
				);
			render('ready');
			await settle();
			return {
				render,
				sent,
				stopped,
				field: container.querySelector('textarea')!,
				send: container.querySelector<HTMLButtonElement>('[aria-label="Send"]')!,
				stop: container.querySelector<HTMLButtonElement>('[aria-label="Stop"]')!,
			};
		}
		/** Longer than a frame, in which the browser takes focus off an element that was hidden. */
		const painted = () => new Promise((resolve) => setTimeout(resolve, 60));

		it('keeps the field focused when the reader sends and stops with the pointer', async () => {
			const { render, field, send, stop } = await chat();
			await userEvent.click(field);
			await userEvent.click(send);
			await painted();
			expect(document.activeElement).toBe(field);
			render('streaming');
			await painted();
			expect(document.activeElement).toBe(field);
			await userEvent.click(stop);
			await painted();
			expect(send.hidden).toBe(false);
			expect(document.activeElement).toBe(field);
		});

		it('does not focus the field, which opens a keyboard on touch, for a press while it had no focus', async () => {
			const { render, field, stop } = await chat();
			render('streaming');
			await painted();
			await userEvent.click(stop);
			await painted();
			expect(document.activeElement).not.toBe(field);
		});

		it('moves focus to the field when the reader sends and stops with the keyboard', async () => {
			const { render, field, send, stop } = await chat();
			send.focus();
			await userEvent.keyboard('{Enter}');
			render('streaming');
			await painted();
			expect(document.activeElement).toBe(field);

			await userEvent.tab();
			expect(document.activeElement).toBe(stop);
			await userEvent.keyboard('{Enter}');
			await painted();
			expect(document.activeElement).toBe(field);
		});

		it('moves focus to the field when a reply ends while the stop button has it', async () => {
			const { render, field, stop } = await chat();
			render('streaming');
			await painted();
			stop.focus();
			render('ready');
			await painted();
			expect(document.activeElement).toBe(field);
		});

		/** Longer than the pause in a double press. */
		const later = () => new Promise((resolve) => setTimeout(resolve, 550));
		const tap = (button: HTMLElement) =>
			button.dispatchEvent(
				new PointerEvent('click', { bubbles: true, cancelable: true, detail: 1, pointerType: 'touch' }),
			);

		it('sends once on a double click, does not stop what it sent, and stops on the next click', async () => {
			const { sent, stopped, send, stop } = await chat();
			await userEvent.dblClick(send);
			await painted();
			expect(sent.mock.calls).toEqual([['Hello']]);
			expect(stopped).not.toHaveBeenCalled();
			expect(stop.hidden).toBe(false);

			await userEvent.click(stop);
			expect(stopped).toHaveBeenCalledOnce();
		});

		it('stops for somebody who goes on clicking', async () => {
			const { sent, stopped, send } = await chat();
			await userEvent.tripleClick(send);
			expect(sent).toHaveBeenCalledOnce();
			expect(stopped).toHaveBeenCalledOnce();
		});

		it('stops once on a double click, and does not send the draft', async () => {
			const { render, sent, stopped, stop } = await chat({ value: 'Half a dra' });
			render('streaming');
			await painted();
			await userEvent.dblClick(stop);
			await painted();
			expect(stopped).toHaveBeenCalledOnce();
			expect(sent).not.toHaveBeenCalled();
		});

		it('takes two quick taps for one, where the browser does not count them, and stops on a later tap', async () => {
			const { sent, stopped, send, stop } = await chat();
			tap(send);
			await painted();
			tap(stop);
			await painted();
			expect(sent).toHaveBeenCalledOnce();
			expect(stopped).not.toHaveBeenCalled();

			await later();
			tap(stop);
			expect(stopped).toHaveBeenCalledOnce();
		});

		it('reads an editor of the app by its text', async () => {
			const { host, send } = await mount({
				input: <div contenteditable="true" role="textbox" aria-label="Message" data-composer-input />,
			});
			expect(send.getAttribute('aria-disabled')).toBe('true');
			await userEvent.click(host.querySelector('[role="textbox"]')!);
			await userEvent.keyboard('Hi');
			expect(send.getAttribute('aria-disabled')).toBe('false');
		});

		it('reads the value of an editor that draws its placeholder as text', async () => {
			const { host, send } = await mount({
				input: (
					<div role="textbox" aria-label="Message" tabIndex={0} data-composer-input>
						Write a message
					</div>
				),
			});
			const editor = host.querySelector<HTMLElement>('[role="textbox"]')!;
			const type = (value: string) => {
				Object.assign(editor, { value });
				editor.dispatchEvent(new InputEvent('input', { bubbles: true }));
			};
			type('');
			expect(send.getAttribute('aria-disabled')).toBe('true');
			type('Hi');
			expect(send.getAttribute('aria-disabled')).toBe('false');
		});

		it('does not send the draft when Enter on stop is held or pressed twice, and sends it on a later Enter', async () => {
			const { render, sent, stopped, field, stop } = await chat({ value: 'Half a dra' });
			render('streaming');
			await painted();
			stop.focus();
			await userEvent.keyboard('{Enter}');
			await painted();
			expect(document.activeElement).toBe(field);
			await userEvent.keyboard('{Enter}');
			expect(sent).not.toHaveBeenCalled();

			await later();
			const held = { key: 'Enter', bubbles: true, cancelable: true, repeat: true };
			field.dispatchEvent(new KeyboardEvent('keydown', held));
			expect(sent).not.toHaveBeenCalled();
			expect(field.value).toBe('Half a dra');

			await userEvent.keyboard('{Enter}');
			expect(stopped).toHaveBeenCalledOnce();
			expect(sent.mock.calls).toEqual([['Half a dra']]);
		});

		it('sends what the reader wrote right after a stop', async () => {
			const { render, sent, field, stop } = await chat({ value: '' });
			render('streaming');
			await painted();
			await userEvent.click(stop);
			await userEvent.fill(field, 'Shorter');
			await userEvent.keyboard('{Enter}');
			expect(sent.mock.calls).toEqual([['Shorter']]);
		});
	});

	describe('composed of its parts', () => {
		type Parts = {
			name?: string;
			placeholder?: string;
			stop?: boolean;
			second?: boolean;
			status?: RuiComposerStatus;
			error?: string;
		};

		async function compose(first: Parts = {}) {
			const container = document.createElement('div');
			document.body.append(container);
			const root = createRoot(container);
			const sent = vi.fn();
			container.addEventListener('submit', (event) => {
				event.preventDefault();
				sent([...new FormData(event.target as HTMLFormElement)]);
			});
			const render = async ({ stop = true, second, name, placeholder, ...props }: Parts) => {
				root.render(
					<RuiComposer {...props}>
						<RuiComposerInput label="Message" name={name} placeholder={placeholder} value="Hello" />
						{second ? <RuiComposerInput label="Another" /> : null}
						<RuiComposerFooter>
							<RuiComposerSend />
							{stop ? <RuiComposerStop /> : null}
						</RuiComposerFooter>
					</RuiComposer>,
				);
				await settle();
			};
			await render(first);
			return {
				render,
				sent,
				field: () => container.querySelector('textarea')!,
				send: container.querySelector<HTMLButtonElement>('[aria-label="Send"]')!,
				stop: () => container.querySelector<HTMLButtonElement>('[aria-label="Stop"]'),
				alert: container.querySelector('[role="alert"]')!,
			};
		}

		it('says why a send failed, with no part for it', async () => {
			const { render, alert } = await compose();
			await render({ status: 'error', error: 'No connection.' });
			expect(alert.textContent).toBe('No connection.');
		});

		it('sends the text under the name of its field, also after a render that changes another prop', async () => {
			const { render, sent, field, send } = await compose({ name: 'body' });
			await render({ name: 'body', placeholder: 'Write' });
			expect(field().placeholder).toBe('Write');
			expect(send.getAttribute('aria-disabled')).toBe('false');
			await userEvent.click(field());
			await userEvent.keyboard('{Enter}');
			expect(sent.mock.calls).toEqual([[[['body', 'Hello']]]]);
		});

		it('keeps the send button, held back, and its focus without a stop button', async () => {
			const { render, sent, send } = await compose({ stop: false });
			send.focus();
			for (const status of ['sending', 'streaming'] as const) {
				await render({ stop: false, status });
				expect(send.checkVisibility()).toBe(true);
				expect(send.getAttribute('aria-disabled')).toBe('true');
				expect(send.hasAttribute('data-busy')).toBe(status === 'sending');
				expect(document.activeElement).toBe(send);
				await userEvent.keyboard('{Enter}');
			}
			expect(sent).not.toHaveBeenCalled();

			await render({ stop: false, status: 'ready' });
			await userEvent.keyboard('{Enter}');
			expect(sent).toHaveBeenCalledOnce();
		});

		it('shows one of the two when the app adds the stop button later', async () => {
			const { render, send, stop } = await compose({ stop: false });
			await render({ stop: true });
			expect(stop()!.checkVisibility()).toBe(false);
			expect(send.checkVisibility()).toBe(true);

			await render({ stop: false, status: 'streaming' });
			await render({ stop: true, status: 'streaming' });
			expect(stop()!.checkVisibility()).toBe(true);
			expect(send.checkVisibility()).toBe(false);
		});

		it.each(['ready', 'streaming'] as const)(
			'shows the send button again when the app removes the stop button while it is %s',
			async (status) => {
				const { render, send, stop } = await compose({ stop: false });
				await render({ stop: true, status: 'sending' });
				expect(stop()!.checkVisibility()).toBe(true);
				expect(send.checkVisibility()).toBe(false);

				await render({ stop: false, status });
				expect(send.checkVisibility()).toBe(true);
				expect(send.getAttribute('aria-disabled')).toBe(String(status === 'streaming'));
			},
		);

		it('warns about a second text field in development', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
			await compose();
			expect(warn).not.toHaveBeenCalled();
			await compose({ second: true });
			expect(warn).toHaveBeenCalledWith(expect.stringContaining('one text field'));
			warn.mockRestore();
		});

		it('does not read the error out again when a part changes', async () => {
			const { render, alert } = await compose({ status: 'error', error: 'No connection.' });
			const text = alert.firstChild;
			await render({ status: 'error', error: 'No connection.', stop: false });
			expect(alert.firstChild).toBe(text);
		});
	});
});
