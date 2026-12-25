import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	createAttachmentsController,
	type Attachment,
	type AttachmentUpload,
	type AttachmentUploadOptions,
	type AttachmentsControllerConfig,
} from './attachments-controller';

const task = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const file = (name: string, type = 'text/plain', size = 3) => new File(['x'.repeat(size)], name, { type });

type Upload = AttachmentUploadOptions & {
	file: File;
	resolve: (value: string) => void;
	reject: (error: unknown) => void;
};

/** An upload a test ends by hand. */
function createUploads() {
	const running: Upload[] = [];
	const upload = vi.fn((file: File, options: AttachmentUploadOptions) => {
		return new Promise<string>((resolve, reject) => running.push({ file, ...options, resolve, reject }));
	});
	const find = (name: string) => running.findLast((other) => other.file.name === name)!;
	return { upload, find, names: () => running.map((other) => other.file.name) };
}

function choose(input: HTMLInputElement, ...files: File[]) {
	const transfer = new DataTransfer();
	for (const item of files) transfer.items.add(item);
	input.files = transfer.files;
	input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
	input.dispatchEvent(new Event('change', { bubbles: true }));
}

type Options = { config?: Partial<AttachmentsControllerConfig>; markup?: string; root?: ParentNode & Node };

describe('AttachmentsController', () => {
	const unhandled = vi.fn((event: PromiseRejectionEvent) => event.preventDefault());

	beforeEach(() => {
		unhandled.mockClear();
		window.addEventListener('unhandledrejection', unhandled);
	});
	afterEach(async () => {
		await task();
		window.removeEventListener('unhandledrejection', unhandled);
		document.body.replaceChildren();
		vi.restoreAllMocks();
		expect(unhandled).not.toHaveBeenCalled();
	});

	const MARKUP = '<form><textarea name="text">Hi</textarea><input type="file" name="files" multiple /></form>';

	function mount({ config, markup = MARKUP, root = document.body }: Options = {}) {
		const container = document.createElement('div');
		container.innerHTML = markup;
		root.append(container);
		const form = container.querySelector('form')!;
		let connect = () => {};
		let disconnect = () => {};
		const host = {
			registerConnectedCallback: (callback: () => void) => (connect = callback),
			registerCleanupCallback: (callback: () => void) => (disconnect = callback),
		};
		const onChange = vi.fn((_attachments: readonly Attachment[]) => {});
		const onReject = vi.fn();
		const controller = createAttachmentsController(host, {
			getInput: () => container.querySelector('input[type="file"]'),
			getDropTarget: () => form,
			getPasteTarget: () => form,
			getBlockedText: ({ file: { name }, state }: Attachment) => `${name}: ${state}`,
			onChange,
			onReject,
			...config,
		} as AttachmentsControllerConfig);
		connect();
		controller.sync();
		return {
			container,
			form,
			controller,
			onChange,
			onReject,
			connect: () => {
				connect();
				controller.sync();
			},
			disconnect: () => disconnect(),
			input: () => container.querySelector<HTMLInputElement>('input[type="file"]')!,
			states: () => controller.attachments.map(({ file: { name }, state }) => `${name} ${state}`),
			sent: () =>
				new FormData(form)
					.getAll('files')
					.map((entry) => (typeof entry === 'string' ? entry : `File ${entry.name}`)),
		};
	}

	const withUpload = (options: Options = {}) => {
		const uploads = createUploads();
		const config = { getUpload: () => uploads.upload, ...options.config } as Partial<AttachmentsControllerConfig>;
		return { ...mount({ ...options, config }), ...uploads };
	};

	describe('without an upload', () => {
		it('lets the files travel in the form, which it never holds back', () => {
			const { controller, form, sent, states } = mount();
			controller.add([file('a.txt'), file('empty.txt', 'text/plain', 0)]);
			expect(states()).toEqual(['a.txt done', 'empty.txt done']);
			expect(sent()).toEqual(['File a.txt', 'File empty.txt']);
			expect(form.checkValidity()).toBe(true);
		});

		it('takes a file once', () => {
			const { controller, input, states } = mount();
			const [a, b] = [file('a.txt'), file('b.txt')];
			choose(input(), a);
			choose(input(), a, b);
			controller.add([b]);
			expect(states()).toEqual(['a.txt done', 'b.txt done']);
		});
	});

	describe('uploads', () => {
		it('runs three at a time, in the order of the list', async () => {
			const { controller, find, names, states } = withUpload();
			controller.add(['a', 'b', 'c', 'd', 'e'].map((name) => file(name)));
			expect(names()).toEqual(['a', 'b', 'c']);
			expect(states()).toEqual(['a uploading', 'b uploading', 'c uploading', 'd waiting', 'e waiting']);

			find('b').resolve('key-b');
			await task();
			expect(names()).toEqual(['a', 'b', 'c', 'd']);
		});

		it('holds the form back until each file is done, then sends what the uploads gave', async () => {
			const { controller, form, input, find, sent } = withUpload();
			const submitted = vi.fn((event: Event) => event.preventDefault());
			form.addEventListener('submit', submitted);
			controller.add([file('a'), file('b')]);
			form.requestSubmit();
			find('b').resolve('key-b');
			await task();
			form.requestSubmit();
			expect(submitted).not.toHaveBeenCalled();
			expect(input().validationMessage).toBe('a: uploading');
			expect(sent()).toEqual(['File a', 'key-b']);

			find('a').resolve('key-a');
			await task();
			form.requestSubmit();
			expect(submitted).toHaveBeenCalledOnce();
			expect(sent()).toEqual(['key-a', 'key-b']);
		});

		it('leaves the files of another input with the same name alone, and adds nothing for a disabled one', async () => {
			const { controller, input, find, sent } = withUpload({
				markup: '<form><input type="file" name="files" multiple /><input id="other" type="file" name="files" /></form>',
			});
			const other = document.querySelector<HTMLInputElement>('#other')!;
			controller.add([file('a')]);
			choose(other, file('a'));
			find('a').resolve('key-a');
			await task();
			expect(sent()).toEqual(['key-a', 'File a']);

			input().disabled = true;
			expect(sent()).toEqual(['File a']);
		});

		it.each([
			[
				'throws',
				() => {
					throw new Error('No');
				},
			],
			['is rejected', () => Promise.reject(new Error('No'))],
			['gives an empty string', () => Promise.resolve('')],
			['gives an object', () => Promise.resolve({ id: 1 })],
			['gives no promise', () => undefined],
		])('counts an upload that %s as failed', async (_, upload) => {
			const { controller, input, states, sent } = mount({
				config: { getUpload: () => upload as never } as never,
			});
			controller.add([file('a')]);
			await task();
			expect(states()).toEqual(['a error']);
			expect(controller.attachments[0].error).toBeInstanceOf(Error);
			expect(input().validationMessage).toBe('a: error');
			expect(sent()).toEqual(['File a']);
		});

		it('uploads a failed file again only when asked', async () => {
			const { controller, find, names, states } = withUpload();
			controller.add([file('a')]);
			find('a').reject(new Error('Offline'));
			await task();
			expect(await controller.startUploads()).toBe(false);
			expect(names()).toEqual(['a']);

			controller.retry(controller.attachments[0].id);
			expect(names()).toEqual(['a', 'a']);
			expect(controller.attachments[0].error).toBeUndefined();
			find('a').resolve('key');
			await task();
			expect(states()).toEqual(['a done']);
		});

		it('stops the upload of a removed file, and gives its place away though the app ignores the signal', async () => {
			const { controller, find, names, states, sent } = withUpload({ config: { getParallel: () => 1 } });
			controller.add([file('a'), file('b')]);
			const removed = find('a');
			controller.remove(controller.attachments[0].id);
			expect(removed.signal.aborted).toBe(true);
			expect(names()).toEqual(['a', 'b']);

			removed.report(50);
			removed.resolve('late');
			await task();
			expect(states()).toEqual(['b uploading']);
			expect(sent()).toEqual(['File b']);
		});

		it('stops one upload, holds the form back for it, and starts it again only when asked', async () => {
			const { controller, form, find, names, states, input, connect, disconnect } = withUpload({
				config: { getParallel: () => 1 },
			});
			controller.add([file('a'), file('b')]);
			const stopped = find('a');
			const changed = vi.fn();
			input().addEventListener('change', changed);
			controller.stop(controller.attachments[0].id);
			expect(stopped.signal.aborted).toBe(true);
			expect(states()).toEqual(['a stopped', 'b uploading']);
			expect(changed).toHaveBeenCalledOnce();

			stopped.reject(stopped.signal.reason);
			find('b').resolve('key-b');
			expect(await controller.startUploads()).toBe(false);
			disconnect();
			await task();
			connect();
			expect(names()).toEqual(['a', 'b']);
			expect(states()).toEqual(['a stopped', 'b done']);
			expect(input().validationMessage).toBe('a: stopped');

			controller.retry(controller.attachments[0].id);
			expect(names()).toEqual(['a', 'b', 'a']);
			find('a').resolve('key-a');
			await task();
			expect(form.checkValidity()).toBe(true);
		});

		it('does not start a stopped file again when a listener on its signal changes the list', () => {
			const { controller, find, names, states } = withUpload({ config: { getParallel: () => 1 } });
			controller.add([file('a')]);
			find('a').signal.addEventListener('abort', () => controller.add([file('b')]));
			controller.stop(controller.attachments[0].id);
			expect(names()).toEqual(['a', 'b']);
			expect(states()).toEqual(['a stopped', 'b uploading']);
		});

		it('starts no further upload when the first one takes the files out', () => {
			const started: string[] = [];
			const upload: AttachmentUpload = ({ name }) => {
				started.push(name);
				controller.clear();
				return new Promise(() => {});
			};
			const { controller } = mount({ config: { getUpload: () => upload } as never });
			controller.add([file('a'), file('b')]);
			expect(started).toEqual(['a']);
			expect(controller.attachments).toEqual([]);
		});

		it('stops a file that waits for its turn, and no file that is done', async () => {
			const { controller, find, names, states } = withUpload({ config: { getParallel: () => 1 } });
			controller.add([file('a'), file('b')]);
			controller.stop(controller.attachments[1].id);
			find('a').resolve('key');
			await task();
			controller.stop(controller.attachments[0].id);
			expect(states()).toEqual(['a done', 'b stopped']);
			expect(names()).toEqual(['a']);
		});

		it('lets uploads that no call started go on when a call is aborted', async () => {
			const { controller, find, states } = withUpload();
			controller.add([file('a')]);
			const send = new AbortController();
			const started = controller.startUploads({ signal: send.signal });
			send.abort();
			expect(await started).toBe(false);
			expect(find('a').signal.aborted).toBe(false);
			expect(states()).toEqual(['a uploading']);
		});

		it('stops the first upload when another file takes its place', () => {
			const { input, find, states } = withUpload({ markup: '<form><input type="file" name="files" /></form>' });
			choose(input(), file('a'));
			const first = find('a');
			choose(input(), file('b'));
			expect(first.signal.aborted).toBe(true);
			expect(states()).toEqual(['b uploading']);
		});

		it('reports whole percentages, once for all that change together', async () => {
			const { controller, find, onChange } = withUpload();
			controller.add([file('a'), file('b')]);
			onChange.mockClear();
			for (const percent of [10.2, 10.9, 12.5]) find('a').report(percent);
			find('b').report(140);
			await task();
			expect(onChange).toHaveBeenCalledOnce();
			expect(controller.attachments.map(({ progress }) => progress)).toEqual([12, 100]);

			find('a').report(12.9);
			await task();
			expect(onChange).toHaveBeenCalledOnce();
			find('a').report(null);
			expect(controller.attachments[0].progress).toBeNull();
		});

		it('takes up an upload the app gives later', async () => {
			const { upload, find } = createUploads();
			let current: typeof upload | undefined;
			const { controller, states } = mount({ config: { getUpload: () => current } as never });
			controller.add([file('a')]);
			expect(states()).toEqual(['a done']);
			current = upload;
			controller.sync();
			expect(states()).toEqual(['a uploading']);
			find('a').resolve('key');
			await task();
			current = undefined;
			controller.sync();
			expect(controller.attachments[0].value).toBeNull();
		});
	});

	describe('started by hand', () => {
		const manual = () => withUpload({ config: { getManual: () => true } });

		it('leaves the form free until the uploads start, then holds it back until they end', async () => {
			const { controller, form, find, names } = manual();
			controller.add([file('a')]);
			expect(names()).toEqual([]);
			expect(form.checkValidity()).toBe(true);

			const started = controller.startUploads();
			expect(form.checkValidity()).toBe(false);
			find('a').resolve('key');
			expect(await started).toBe(true);
			expect(form.checkValidity()).toBe(true);
		});

		it('shares one run between two starts, with the files added meanwhile', async () => {
			const { controller, find, names } = manual();
			controller.add([file('a')]);
			const started = controller.startUploads();
			const again = controller.startUploads();
			controller.add([file('b')]);
			expect(names()).toEqual(['a', 'b']);
			find('a').resolve('key');
			find('b').reject(new Error('No'));
			expect(await Promise.all([started, again])).toEqual([false, false]);
		});

		it('puts the files back when the send is stopped, and starts them anew with the next one', async () => {
			const { controller, form, find, names, states, input } = manual();
			controller.add([file('a'), file('b')]);
			const send = new AbortController();
			const started = controller.startUploads({ signal: send.signal });
			find('a').resolve('key-a');
			await task();
			const { signal, resolve } = find('b');
			const changed = vi.fn();
			input().addEventListener('change', changed);
			send.abort();
			expect(await started).toBe(false);
			expect(signal.aborted).toBe(true);
			expect(states()).toEqual(['a done', 'b waiting']);
			expect(form.checkValidity()).toBe(true);
			expect(changed).toHaveBeenCalledOnce();

			resolve('late');
			await task();
			expect(states()).toEqual(['a done', 'b waiting']);
			const next = controller.startUploads();
			expect(names()).toEqual(['a', 'b', 'b']);
			find('b').resolve('key-b');
			expect(await next).toBe(true);
		});

		it('also puts back a file that was added or tried again during the send', async () => {
			const { controller, find, states } = manual();
			controller.add([file('a'), file('b')]);
			const send = new AbortController();
			void controller.startUploads({ signal: send.signal });
			find('a').reject(new Error('No'));
			await task();
			controller.retry(controller.attachments[0].id);
			controller.add([file('c')]);
			expect(states()).toEqual(['a uploading', 'b uploading', 'c uploading']);
			send.abort();
			expect(states()).toEqual(['a waiting', 'b waiting', 'c waiting']);
		});

		it('goes on while another call waits for the same uploads', async () => {
			const { controller, find, states } = manual();
			controller.add([file('a')]);
			const first = new AbortController();
			const second = new AbortController();
			const starts = [first, second].map(({ signal }) => controller.startUploads({ signal }));
			first.abort();
			expect(await starts[0]).toBe(false);
			expect(states()).toEqual(['a uploading']);
			second.abort();
			expect(await starts[1]).toBe(false);
			expect(find('a').signal.aborted).toBe(true);
		});

		it('starts nothing with a signal that is aborted already', async () => {
			const { controller, names } = manual();
			controller.add([file('a')]);
			expect(await controller.startUploads({ signal: AbortSignal.abort() })).toBe(false);
			expect(names()).toEqual([]);
		});

		it('leaves nothing on the signal of the app, however the call ends', async () => {
			const { controller, disconnect, find } = manual();
			const send = new AbortController();
			const added = vi.spyOn(send.signal, 'addEventListener');
			const removed = vi.spyOn(send.signal, 'removeEventListener');
			const start = () => controller.startUploads({ signal: send.signal });
			controller.add([file('a')]);
			const done = start();
			find('a').resolve('key');
			expect(await done).toBe(true);
			expect(removed.mock.calls).toEqual(added.mock.calls);

			controller.add([file('b')]);
			const left = start();
			disconnect();
			expect(await left).toBe(false);
			expect(find('b').signal.aborted).toBe(true);
			expect(added).toHaveBeenCalledTimes(2);
			expect(removed.mock.calls).toEqual(added.mock.calls);
		});

		it('is done at once with no file to upload', async () => {
			expect(await manual().controller.startUploads()).toBe(true);
		});

		it('puts the files back when the host leaves, and starts them with the next call', async () => {
			const { controller, form, disconnect, connect, find, names } = manual();
			controller.add([file('a')]);
			const started = controller.startUploads();
			const { signal } = find('a');
			disconnect();
			await task();
			expect(signal.aborted).toBe(true);
			expect(await started).toBe(false);
			expect(form.checkValidity()).toBe(false);

			connect();
			expect(names()).toEqual(['a']);
			expect(form.checkValidity()).toBe(true);
			const send = new AbortController();
			const next = controller.startUploads({ signal: send.signal });
			expect(names()).toEqual(['a', 'a']);
			send.abort();
			expect(await next).toBe(false);
			expect(find('a').signal.aborted).toBe(true);
		});

		it('starts nothing again when a listener on the signal of an upload changes the list', async () => {
			const { controller, form, find, names, states } = manual();
			controller.add([file('a'), file('b')]);
			const send = new AbortController();
			const started = controller.startUploads({ signal: send.signal });
			find('a').signal.addEventListener('abort', () => controller.add([file('c')]));
			send.abort();
			expect(await started).toBe(false);
			expect(names()).toEqual(['a', 'b']);
			expect(states()).toEqual(['a waiting', 'b waiting', 'c waiting']);
			expect(form.checkValidity()).toBe(true);
		});

		it('lets the uploads go on when they stop being started by hand before the abort', async () => {
			let isManual = true;
			const { controller, find, names, states } = withUpload({ config: { getManual: () => isManual } });
			controller.add([file('a')]);
			const send = new AbortController();
			const started = controller.startUploads({ signal: send.signal });
			isManual = false;
			controller.sync();
			send.abort();
			expect(await started).toBe(false);
			expect(find('a').signal.aborted).toBe(false);
			isManual = true;
			void controller.startUploads();
			expect(names()).toEqual(['a']);
			expect(states()).toEqual(['a uploading']);
		});
	});

	describe('ways to add files', () => {
		const drag = (target: EventTarget, type: string, files: File[], data: Record<string, string> = {}) => {
			const dataTransfer = new DataTransfer();
			for (const item of files) dataTransfer.items.add(item);
			for (const [format, text] of Object.entries(data)) dataTransfer.setData(format, text);
			const event = new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer });
			target.dispatchEvent(event);
			return event;
		};
		const paste = (target: EventTarget, files: File[], data: Record<string, string> = {}) => {
			const clipboardData = new DataTransfer();
			for (const item of files) clipboardData.items.add(item);
			for (const [format, text] of Object.entries(data)) clipboardData.setData(format, text);
			const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData });
			target.dispatchEvent(event);
			return event;
		};

		it('fires input and change on the input for each change, with the files in it', async () => {
			const { form, controller, find } = withUpload();
			const heard: string[] = [];
			for (const type of ['input', 'change']) {
				form.addEventListener(type, ({ target }) => {
					const { files } = target as HTMLInputElement;
					heard.push(`${type} ${Array.from(files!, ({ name }) => name).join()}`);
				});
			}
			const text = form.querySelector('textarea')!;
			const expectHeard = (names: string) => {
				expect(heard.splice(0)).toEqual([`input ${names}`, `change ${names}`]);
			};
			expect(drag(text, 'drop', [file('a')]).defaultPrevented).toBe(true);
			expectHeard('a');
			expect(paste(text, [file('b')]).defaultPrevented).toBe(true);
			expectHeard('a,b');
			controller.remove(controller.attachments[0].id);
			expectHeard('b');
			find('b').resolve('key');
			await task();
			expectHeard('b');
		});

		it('has the merged files ready for the first listener of a choice', () => {
			const { controller, input } = mount();
			controller.add([file('a')]);
			const seen: number[] = [];
			window.addEventListener('input', () => seen.push(input().files!.length), { once: true });
			choose(input(), file('b'));
			expect(seen).toEqual([2]);
		});

		it('leaves a paste of text alone, also with a picture of it, but takes a file that brings its name', () => {
			const { form, states } = mount();
			expect(paste(form, [], { 'text/plain': 'Hi' }).defaultPrevented).toBe(false);
			const copied = { 'text/plain': 'Cells', 'text/html': '<b>Cells</b>' };
			expect(paste(form, [file('cells.png', 'image/png')], copied).defaultPrevented).toBe(false);
			expect(states()).toEqual([]);
			paste(form, [file('a')], { 'text/plain': 'a' });
			expect(states()).toEqual(['a done']);
		});

		it('marks the area while files are over it, and leaves dragged text to the browser', () => {
			const { form } = mount();
			const dragging = () => form.hasAttribute('data-dragging');
			expect(drag(form, 'dragover', [], { 'text/plain': 'word' }).defaultPrevented).toBe(false);
			expect(dragging()).toBe(false);
			expect(drag(form, 'dragover', [file('a')]).defaultPrevented).toBe(true);
			expect(dragging()).toBe(true);
			drag(form, 'drop', [file('a')]);
			expect(dragging()).toBe(false);
		});

		it('gives a drop to the inner of two areas, whichever came first', () => {
			const outer = mount({ markup: `<form><input type="file" multiple /><p></p></form>` });
			const area = outer.form.querySelector('p')!;
			const inner = mount({ root: area, config: { getDropTarget: () => area } });
			drag(area, 'dragover', [file('a')]);
			expect(outer.form.hasAttribute('data-dragging')).toBe(false);
			drag(area, 'drop', [file('a')]);
			expect(inner.states()).toEqual(['a done']);
			expect(outer.states()).toEqual([]);
		});

		it('refuses files while the input is disabled, without opening them in the page', () => {
			const { form, input, states } = mount();
			input().disabled = true;
			expect(drag(form, 'drop', [file('a')]).defaultPrevented).toBe(true);
			expect(paste(form, [file('a')]).defaultPrevented).toBe(false);
			expect(states()).toEqual([]);
		});

		it('refuses a folder and a file outside the limits, and says why once', () => {
			const { form, onReject, states } = mount({ config: { getLimits: () => ({ maxSize: 5 }) } });
			const isDirectory = (entry: string) => ({ isDirectory: entry === 'folder' }) as FileSystemEntry;
			vi.spyOn(DataTransferItem.prototype, 'webkitGetAsEntry').mockImplementation(function (
				this: DataTransferItem,
			) {
				return isDirectory(this.getAsFile()!.name);
			});
			drag(form, 'drop', [file('folder', '', 0), file('large', '', 6), file('a')]);
			expect(states()).toEqual(['a done']);
			expect(onReject).toHaveBeenCalledOnce();
			const [rejected] = onReject.mock.calls[0];
			expect(rejected.map((item: { file: File; reason: string }) => `${item.file.name} ${item.reason}`)).toEqual([
				'large size',
				'folder type',
			]);
		});
	});

	describe('reset', () => {
		it('stops the uploads and empties the list, but keeps files added right after it', async () => {
			const { controller, form, find, states, sent } = withUpload();
			const again = file('a');
			controller.add([again]);
			const { signal } = find('a');
			form.reset();
			controller.add([again, file('b')]);
			await task();
			expect(signal.aborted).toBe(true);
			expect(states()).toEqual(['a uploading', 'b uploading']);
			expect(sent()).toEqual(['File a', 'File b']);
		});

		it('keeps the files when the app prevents the reset', async () => {
			const { controller, form, states } = mount();
			controller.add([file('a')]);
			form.addEventListener('reset', (event) => event.preventDefault());
			form.reset();
			await task();
			expect(states()).toEqual(['a done']);
		});
	});

	describe('the input', () => {
		it('gives its files and validity to an input that takes its place', async () => {
			const { controller, form, input, find } = withUpload();
			controller.add([file('a')]);
			const next = input().cloneNode() as HTMLInputElement;
			next.setCustomValidity('');
			input().replaceWith(next);
			await task();
			expect(next.files).toHaveLength(1);
			expect(form.checkValidity()).toBe(false);
			find('a').resolve('key');
			await task();
			expect(form.checkValidity()).toBe(true);
		});

		it('takes up files chosen before it was there', () => {
			const { container, controller, input } = mount({ markup: '<form></form>' });
			container.querySelector('form')!.innerHTML = '<input type="file" name="files" />';
			const transfer = new DataTransfer();
			transfer.items.add(file('early'));
			input().files = transfer.files;
			controller.sync();
			expect(controller.attachments.map((attachment) => attachment.file.name)).toEqual(['early']);
		});

		it('works outside its form, and in a shadow root', async () => {
			const markup = '<form id="far"></form><input type="file" name="files" form="far" />';
			const shadow = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
			for (const root of [document.body, shadow]) {
				const { input, form, find, sent } = withUpload({ markup, root });
				choose(input(), file('a'));
				find('a').resolve('key');
				await task();
				expect(sent()).toEqual(['key']);
				form.reset();
				await task();
				expect(sent()).toEqual(['File ']);
			}
		});

		it('warns in development when a hidden input holds its form back', () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const { controller, input } = withUpload();
			input().hidden = true;
			expect(warn).not.toHaveBeenCalled();
			controller.add([file('a')]);
			expect(warn).toHaveBeenCalledWith(expect.stringContaining('not displayed'));
		});
	});

	describe('a host that leaves', () => {
		it('lets the uploads run while it only moves', async () => {
			const { controller, disconnect, connect, find, states } = withUpload();
			controller.add([file('a')]);
			disconnect();
			connect();
			await task();
			expect(find('a').signal.aborted).toBe(false);
			find('a').resolve('key');
			await task();
			expect(states()).toEqual(['a done']);
		});

		it('does not let the form send a file the app expects a string for', async () => {
			const { controller, form, disconnect, connect, find, sent } = withUpload();
			controller.add([file('a')]);
			find('a').resolve('key');
			await task();
			expect(form.checkValidity()).toBe(true);
			disconnect();
			await task();
			expect(form.checkValidity()).toBe(false);
			connect();
			expect(form.checkValidity()).toBe(true);
			expect(sent()).toEqual(['key']);
		});

		it('hears nothing more', async () => {
			const { form, input, onChange, disconnect } = mount();
			disconnect();
			choose(input(), file('a'));
			form.reset();
			await task();
			expect(onChange).not.toHaveBeenCalled();
		});
	});

	it('shows only pictures that cannot run scripts, and gives back all it holds, without reading a file', async () => {
		const live = new Set<string>();
		const { createObjectURL, revokeObjectURL } = URL;
		vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
			const url = createObjectURL.call(URL, blob);
			live.add(url);
			return url;
		});
		vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
			live.delete(url);
			revokeObjectURL.call(URL, url);
		});
		const reads = [
			...(['arrayBuffer', 'text', 'stream', 'slice'] as const).map((method) => vi.spyOn(Blob.prototype, method)),
			vi.spyOn(FileReader.prototype, 'readAsDataURL'),
		];
		const { controller, form, disconnect, connect, upload } = withUpload();
		const show = () => controller.attachments.map(({ id }) => controller.preview(id));
		const fill = () => controller.add(Array.from({ length: 200 }, (_, index) => file(`${index}.png`, 'image/png')));

		controller.add([file('a.svg', 'image/svg+xml'), file('a.pdf', 'application/pdf')]);
		expect(show()).toEqual([null, null]);
		fill();
		expect(show()).toEqual(show());
		expect(live.size).toBe(200);

		controller.remove(controller.attachments[5].id);
		expect(live.size).toBe(199);
		controller.clear();
		expect(live.size).toBe(0);
		fill();
		show();
		form.reset();
		await task();
		expect(live.size).toBe(0);
		fill();
		show();
		disconnect();
		await task();
		expect(live.size).toBe(0);
		expect(upload.mock.calls.every(([, { signal }]) => signal.aborted)).toBe(true);
		connect();
		show();
		expect(live.size).toBe(200);
		controller.clear();
		expect(live.size).toBe(0);
		for (const read of reads) expect(read).not.toHaveBeenCalled();
	});
});
