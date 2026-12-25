import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../attachment/attachment.css';
import '../button/button.css';
import '../composer/composer.css';
import './attachment-list.css';
import {
	RuiComposer,
	RuiComposerAttachments,
	RuiComposerFooter,
	RuiComposerInput,
	RuiComposerSend,
	RuiComposerTools,
} from '../composer';
import { RuiAttachmentInput, RuiAttachmentList, type AttachmentUpload, type RuiAttachmentListProps } from './index';

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const file = (name: string, type = 'text/plain') => new File(['abc'], name, { type });

describe('RuiAttachmentList in a composer', () => {
	afterEach(() => document.body.replaceChildren());

	function createUpload() {
		const ends = new Map<string, { resolve: (value: string) => void; reject: (error: unknown) => void }>();
		const upload: AttachmentUpload = ({ name }) => {
			return new Promise((resolve, reject) => ends.set(name, { resolve, reject }));
		};
		return { upload, ends };
	}

	async function mount({ text = '', ...props }: RuiAttachmentListProps & { text?: string } = {}) {
		const container = document.createElement('div');
		document.body.append(container);
		const sent = vi.fn();
		container.addEventListener('submit', (event) => {
			event.preventDefault();
			sent([...new FormData(event.target as HTMLFormElement)].map(([name, value]) => [name, nameOf(value)]));
		});
		createRoot(container).render(
			<RuiComposer enctype="multipart/form-data">
				<RuiComposerAttachments>
					<RuiAttachmentList {...props} />
				</RuiComposerAttachments>
				<RuiComposerInput label="Message" value={text} />
				<RuiComposerFooter>
					<RuiComposerTools>
						<RuiAttachmentInput label="Add files" name="files" multiple />
					</RuiComposerTools>
					<RuiComposerSend />
				</RuiComposerFooter>
			</RuiComposer>,
		);
		await settle();
		const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
		return {
			container,
			sent,
			input,
			form: container.querySelector('form')!,
			host: container.querySelector('rui-attachment-list')!,
			field: container.querySelector('textarea')!,
			send: container.querySelector<HTMLButtonElement>('[aria-label="Send"]')!,
			alert: container.querySelector('[role="alert"]')!,
			names: () => [...container.querySelectorAll('.rui-attachment__title')].map((node) => node.textContent),
			paste: async (...files: File[]) => {
				const clipboardData = new DataTransfer();
				for (const item of files) clipboardData.items.add(item);
				const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData });
				container.querySelector('textarea')!.dispatchEvent(event);
				await settle();
			},
		};
	}

	const nameOf = (value: FormDataEntryValue) => (typeof value === 'string' ? value : `File ${value.name}`);

	it('sends a file without text, and nothing once it is removed', async () => {
		const { paste, field, send, sent, names } = await mount();
		await paste(file('a.txt'));
		expect(names()).toEqual(['a.txt']);
		expect(send.getAttribute('aria-disabled')).toBe('false');
		await userEvent.click(field);
		await userEvent.keyboard('{Enter}');
		expect(sent.mock.calls).toEqual([
			[
				[
					['message', ''],
					['files', 'File a.txt'],
				],
			],
		]);

		await userEvent.click(document.querySelector('[aria-label="Remove a.txt"]')!);
		expect(names()).toEqual([]);
		expect(send.getAttribute('aria-disabled')).toBe('true');
	});

	it('says why a send waits, and keeps focus in the text field', async () => {
		const { upload, ends } = createUpload();
		const { paste, field, sent, alert, input } = await mount({ upload, text: 'Look' });
		await paste(file('a.txt'), file('b.txt'));
		const checked = vi.fn();
		input.addEventListener('invalid', checked);
		await settle();
		expect(checked).not.toHaveBeenCalled();

		await userEvent.click(field);
		await userEvent.keyboard('{Enter}');
		expect(alert.textContent).toBe('a.txt is not uploaded yet.');
		expect(document.activeElement).toBe(field);
		expect(sent).not.toHaveBeenCalled();

		ends.get('a.txt')!.resolve('key-a');
		ends.get('b.txt')!.resolve('key-b');
		await settle();
		expect(alert.textContent).toBe('');
		await userEvent.keyboard('{Enter}');
		expect(sent.mock.calls).toEqual([
			[
				[
					['message', 'Look'],
					['files', 'key-a'],
					['files', 'key-b'],
				],
			],
		]);
	});

	it('keeps its files in view when the app renders again, as after a failed send', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		const render = (status: 'ready' | 'error') =>
			createRoot(container).render(
				<RuiComposer
					label="Message"
					status={status}
					error="Not sent."
					attachments={<RuiAttachmentList />}
					tools={<RuiAttachmentInput label="Add files" name="files" multiple />}
				/>,
			);
		render('ready');
		await settle();
		const list = container.querySelector('[data-ref="list"]')!;
		expect(list.checkVisibility()).toBe(false);
		container.querySelector('rui-attachment-list')!.files = [file('a.txt')];
		expect(list.checkVisibility()).toBe(true);
		render('error');
		await settle();
		expect(container.querySelector('[role="alert"]')!.textContent).toBe('Not sent.');
		expect(list.checkVisibility()).toBe(true);
	});

	it('leaves another field that is not valid to the browser', async () => {
		const { upload } = createUpload();
		const { paste, form, field, alert, input } = await mount({ upload });
		field.required = true;
		await paste(file('a.txt'));
		input.focus();
		form.requestSubmit();
		expect(alert.textContent).toBe('a.txt is not uploaded yet.');
		expect(document.activeElement).toBe(field);
	});

	it('drops the reason with a reset', async () => {
		const { upload } = createUpload();
		const { paste, form, alert, names } = await mount({ upload, text: 'Look' });
		await paste(file('a.txt'));
		form.requestSubmit();
		expect(alert.textContent).not.toBe('');
		form.reset();
		await settle();
		expect(alert.textContent).toBe('');
		expect(names()).toEqual([]);
		expect(form.checkValidity()).toBe(true);
	});

	it('drops the message about a refused file with a reset', async () => {
		const { paste, form, host } = await mount({ maxSize: 1 });
		const message = host.querySelector('[role="status"]')!;
		await paste(file('big.zip'));
		expect(message.textContent).toContain('big.zip is larger than');
		form.reset();
		await settle();
		expect(message.textContent).toBe('');
	});

	it('keeps the reason up to date while it holds the send back', async () => {
		const { upload, ends } = createUpload();
		const { container, paste, form, alert } = await mount({ upload, text: 'Look' });
		await paste(file('a.txt'), file('b.txt'));
		form.requestSubmit();
		expect(alert.textContent).toBe('a.txt is not uploaded yet.');

		ends.get('a.txt')!.resolve('key-a');
		ends.get('b.txt')!.reject(new Error('No'));
		await settle();
		expect(alert.textContent).toBe('b.txt was not uploaded. Try again, or remove it.');
		expect(alert.getAttribute('aria-live')).toBe('polite');

		form.requestSubmit();
		expect(alert.textContent).toBe('b.txt was not uploaded. Try again, or remove it.');
		expect(alert.hasAttribute('aria-live')).toBe(false);

		const text = alert.firstChild;
		await paste(file('c.txt'));
		expect(alert.firstChild).toBe(text);

		await userEvent.click(container.querySelector('[aria-label="Remove c.txt"]')!);
		await userEvent.click(container.querySelector('[aria-label="Try again: b.txt"]')!);
		await settle();
		expect(alert.textContent).toBe('b.txt is not uploaded yet.');

		ends.get('b.txt')!.resolve('key-b');
		await settle();
		expect(alert.textContent).toBe('');
		expect(alert.hasAttribute('aria-live')).toBe(false);
	});

	it('stops an upload beside the remove button, says why the send waits, and starts it again', async () => {
		const signals: AbortSignal[] = [];
		const upload: AttachmentUpload = (_, { signal }) => {
			signals.push(signal);
			return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
		};
		const { container, paste, form, alert } = await mount({ upload, text: 'Look' });
		const labels = () =>
			[...container.querySelectorAll('.rui-attachment button')].map((button) =>
				button.getAttribute('aria-label'),
			);
		await paste(file('a.txt'));
		expect(labels()).toEqual(['Stop upload: a.txt', 'Remove a.txt']);

		container.querySelector<HTMLElement>('[aria-label="Stop upload: a.txt"]')!.focus();
		await userEvent.keyboard('{Enter}');
		await settle();
		expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
		expect(labels()).toEqual(['Try again: a.txt', 'Remove a.txt']);
		expect(document.activeElement!.getAttribute('aria-label')).toBe('Try again: a.txt');
		expect(container.querySelector('.rui-attachment')!.textContent).toContain('Stopped');
		form.requestSubmit();
		expect(alert.textContent).toBe('a.txt was not uploaded. Try again, or remove it.');

		await userEvent.click(container.querySelector('[aria-label="Try again: a.txt"]')!);
		expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
		expect(labels()).toEqual(['Stop upload: a.txt', 'Remove a.txt']);

		container.remove();
		await settle();
		expect(signals.every(({ aborted }) => aborted)).toBe(true);
	});

	describe('a second press', () => {
		async function uploading() {
			const upload = vi.fn<AttachmentUpload>(() => new Promise(() => {}));
			const { container, host, paste } = await mount({ upload });
			await paste(file('a.txt'));
			const button = (label: string) => container.querySelector<HTMLElement>(`[aria-label="${label}: a.txt"]`)!;
			const states = () => host.attachments.map(({ state }) => state);
			return { upload, button, states };
		}

		it('does not start the upload again on a double click on stop, but does with the next click', async () => {
			const { upload, button, states } = await uploading();
			await userEvent.dblClick(button('Stop upload'));
			await settle();
			expect(states()).toEqual(['stopped']);
			expect(upload).toHaveBeenCalledOnce();

			await userEvent.click(button('Try again'));
			expect(states()).toEqual(['uploading']);
		});

		it('does not start the upload again on a triple click on stop', async () => {
			const { upload, button, states } = await uploading();
			await userEvent.tripleClick(button('Stop upload'));
			await settle();
			expect(states()).toEqual(['stopped']);
			expect(upload).toHaveBeenCalledOnce();
		});

		it('does not stop the upload again on a double click on try again', async () => {
			const { button, states } = await uploading();
			await userEvent.click(button('Stop upload'));
			await settle();
			const retry = button('Try again');
			await userEvent.dblClick(retry, { position: { x: retry.offsetWidth - 4, y: 8 } });
			await settle();
			expect(states()).toEqual(['uploading']);
		});

		it('takes two quick taps for one, where the browser does not count them', async () => {
			const { button, states } = await uploading();
			const tap = (target: HTMLElement) =>
				target.dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerType: 'touch' }));
			tap(button('Stop upload'));
			tap(button('Try again'));
			expect(states()).toEqual(['stopped']);
			await new Promise((resolve) => setTimeout(resolve, 550));
			tap(button('Try again'));
			expect(states()).toEqual(['uploading']);
		});

		it('does nothing more for a quick second Enter, or one that is held down', async () => {
			const { upload, button, states } = await uploading();
			button('Stop upload').focus();
			await userEvent.keyboard('{Enter}{Enter}');
			expect(states()).toEqual(['stopped']);
			await new Promise((resolve) => setTimeout(resolve, 550));
			await userEvent.keyboard('{Enter>30/}');
			expect(states()).toEqual(['uploading']);
			expect(upload).toHaveBeenCalledTimes(2);
		});
	});

	it('moves focus from a stop button to the file when the upload ends, where Enter does nothing', async () => {
		const { upload, ends } = createUpload();
		const { container, names, input, paste } = await mount({ upload });
		await paste(file('a.txt'));
		container.querySelector<HTMLElement>('[aria-label="Stop upload: a.txt"]')!.focus();
		input.disabled = true;
		ends.get('a.txt')!.resolve('key-a');
		await settle();
		expect(document.activeElement).toBe(container.querySelector('.rui-attachment'));
		await userEvent.keyboard('{Enter}');
		expect(names()).toEqual(['a.txt']);
	});

	it('moves focus from a stop button to the one that tries again when the upload fails', async () => {
		const { upload, ends } = createUpload();
		const { container, paste } = await mount({ upload });
		await paste(file('a.txt'));
		container.querySelector<HTMLElement>('[aria-label="Stop upload: a.txt"]')!.focus();
		ends.get('a.txt')!.reject(new Error('No'));
		await settle();
		expect(document.activeElement!.getAttribute('aria-label')).toBe('Try again: a.txt');
	});

	it('moves focus to the file after another try while the input is disabled, as its remove button is then', async () => {
		const { upload, ends } = createUpload();
		const { container, host, input, paste } = await mount({ upload });
		await paste(file('a.txt'));
		ends.get('a.txt')!.reject(new Error('No'));
		await settle();
		input.disabled = true;
		await userEvent.click(container.querySelector('[aria-label="Try again: a.txt"]')!);
		await settle();
		expect(host.attachments.map(({ state }) => state)).toEqual(['uploading']);
		expect(document.activeElement).toBe(container.querySelector('.rui-attachment'));
	});

	it('keeps focus on the file while the window is in the background, where `:focus` matches nothing', async () => {
		const { upload, ends } = createUpload();
		const { container, paste } = await mount({ upload });
		await paste(file('a.txt'));
		container.querySelector<HTMLElement>('[aria-label="Stop upload: a.txt"]')!.focus();
		const { matches, querySelector } = Element.prototype;
		vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
			return !selector.includes(':focus') && matches.call(this, selector);
		});
		vi.spyOn(Element.prototype, 'querySelector').mockImplementation(function (this: Element, selector: string) {
			return selector.includes(':focus') ? null : querySelector.call(this, selector);
		});
		ends.get('a.txt')!.resolve('key-a');
		await settle();
		vi.restoreAllMocks();
		expect(document.activeElement).toBe(container.querySelector('.rui-attachment'));
	});

	it('stops the uploads of a send with the signal of that send', async () => {
		const { upload } = createUpload();
		const { host, paste, form } = await mount({ upload, manual: true, text: 'Look' });
		await paste(file('a.txt'));
		const send = new AbortController();
		const started = host.startUploads({ signal: send.signal });
		expect(form.checkValidity()).toBe(false);
		send.abort();
		expect(await started).toBe(false);
		expect(host.attachments.map(({ state }) => state)).toEqual(['waiting']);
		expect(form.checkValidity()).toBe(true);
	});

	it('drops the reason when the app replaces the file input it came from', async () => {
		const { upload, ends } = createUpload();
		const { paste, form, input, alert, sent } = await mount({ upload, text: 'Look' });
		await paste(file('a.txt'));
		form.requestSubmit();
		expect(alert.textContent).toBe('a.txt is not uploaded yet.');

		const next = input.cloneNode() as HTMLInputElement;
		input.replaceWith(next);
		await settle();
		ends.get('a.txt')!.resolve('key-a');
		await settle();
		expect(alert.textContent).toBe('');
		form.requestSubmit();
		expect(sent).toHaveBeenCalledOnce();
	});

	it('keeps the element of each file, so an outcome is not read out again for the one that takes its place', async () => {
		const { upload, ends } = createUpload();
		const { paste, container } = await mount({ upload });
		await paste(file('a.txt'), file('b.txt'));
		ends.get('b.txt')!.reject(new Error('No'));
		await settle();
		const second = container.querySelectorAll('.rui-attachment')[1];
		container.querySelector<HTMLElement>('[aria-label="Remove a.txt"]')!.click();
		await settle();
		expect(container.querySelector('.rui-attachment')).toBe(second);
		expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove b.txt');
	});

	it('reads out each outcome once with its reason, and the same one again after another try', async () => {
		const { upload, ends } = createUpload();
		const error = (cause: unknown) => (cause as Error).message;
		const { paste, host, container } = await mount({ upload, uploadTexts: { error } });
		expect(host.querySelector('[aria-live="polite"]')!.textContent).toBe('');
		const heard: string[] = [];
		const observer = new MutationObserver((records) => {
			const regions = records.map(({ target }) => target as Element);
			heard.push(
				...regions.filter((target) => target.ariaLive === 'polite').map(({ textContent }) => textContent!),
			);
		});
		observer.observe(host, { childList: true, subtree: true });
		const said = async () => {
			await new Promise((resolve) => setTimeout(resolve, 200));
			return heard.splice(0).filter(Boolean);
		};
		await paste(file('a.txt'), file('b.txt'), file('c.txt'));
		expect(await said()).toEqual([]);

		await userEvent.click(container.querySelector('[aria-label="Remove c.txt"]')!);
		ends.get('a.txt')!.reject(new Error('Too slow'));
		ends.get('b.txt')!.resolve('key-b');
		ends.get('c.txt')!.resolve('key-c');
		expect(await said()).toEqual(['a.txt: Too slow. b.txt: Uploaded']);

		const next = container.cloneNode(false);
		document.body.append(next);
		next.appendChild(host.closest('rui-composer')!);
		expect(await said()).toEqual([]);

		await userEvent.click(host.querySelector('[aria-label="Try again: a.txt"]')!);
		ends.get('a.txt')!.reject(new Error('Too slow'));
		expect(await said()).toEqual(['a.txt: Too slow']);

		await userEvent.click(host.querySelector('[aria-label="Try again: a.txt"]')!);
		await userEvent.click(host.querySelector('[aria-label="Stop upload: a.txt"]')!);
		expect(await said()).toEqual(['a.txt: Stopped']);
		observer.disconnect();
	});

	it('shows a small picture of a picture, and says which files it refused', async () => {
		const { paste, container, host } = await mount({ maxFiles: 1 });
		await paste(file('a.png', 'image/png'), file('b.txt'));
		const picture = container.querySelector('img')!;
		expect(picture.src).toMatch(/^blob:/);
		expect(picture.alt).toBe('');
		expect(host.querySelector('.rui-attachment-list__message')!.textContent).toBe(
			'b.txt was not added. The limit is 1.',
		);
	});

	it('takes the file input of its name', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<form>
				<input type="file" name="cover" />
				<input type="file" name="files" multiple />
				<RuiAttachmentList name="files" />
			</form>,
		);
		await settle();
		const dataTransfer = new DataTransfer();
		dataTransfer.items.add(file('a.txt'));
		container
			.querySelector('form')!
			.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
		const count = (name: string) => container.querySelector<HTMLInputElement>(`[name="${name}"]`)!.files!.length;
		expect([count('cover'), count('files')]).toEqual([0, 1]);
	});
});
