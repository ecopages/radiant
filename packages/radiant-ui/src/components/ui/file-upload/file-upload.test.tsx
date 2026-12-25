import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import './file-upload.css';
import '../attachment/attachment.css';
import '../progress/progress.css';
import { RuiField, RuiFieldError } from '../field';
import { RuiForm } from '../form';
import { RuiLabel } from '../label';
import { RuiFileUpload, type AttachmentUpload, type RuiFileUploadElement, type RuiFileUploadProps } from './index';

const settled = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const file = (name: string, size = 3, type = 'text/plain') => new File(['x'.repeat(size)], name, { type });

describe('rui-file-upload', () => {
	afterEach(() => document.body.replaceChildren());

	async function mountView(view: JsxRenderable) {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(view);
		await settled();
		const host = container.querySelector<RuiFileUploadElement>('rui-file-upload')!;
		return {
			container,
			host,
			input: host.querySelector<HTMLInputElement>('input[type="file"]')!,
			names: () => [...host.querySelectorAll('.rui-attachment__title')].map((node) => node.textContent),
			message: () => host.querySelector('[role="status"]')!.textContent,
		};
	}
	const mount = (props: RuiFileUploadProps = {}) =>
		mountView(
			<form>
				<RuiFileUpload name="docs" {...props}>
					Drop files here
				</RuiFileUpload>
			</form>,
		);

	/** What the browser does when the user picks or drops files: it replaces the input's files, then sends both events. */
	function choose(input: HTMLInputElement, ...files: File[]) {
		const transfer = new DataTransfer();
		for (const item of files) transfer.items.add(item);
		input.files = transfer.files;
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
	}

	it('adds a second choice to the first and submits both in a plain form', async () => {
		const { container, input, names } = await mount({ multiple: true });
		choose(input, file('a.txt'));
		choose(input, file('b.txt', 1500));

		expect(names()).toEqual(['a.txt', 'b.txt']);
		const submitted = new FormData(container.querySelector('form')!).getAll('docs') as File[];
		expect(submitted.map(({ name }) => name)).toEqual(['a.txt', 'b.txt']);
	});

	it('keeps its files in view when the app renders again', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		const render = (error: string) =>
			createRoot(container).render(
				<form>
					<RuiFileUpload name="docs">Drop files here</RuiFileUpload>
					{error}
				</form>,
			);
		render('');
		await settled();
		const list = container.querySelector('[data-ref="list"]')!;
		expect(list.checkVisibility()).toBe(false);
		choose(container.querySelector('input')!, file('a.txt'));
		expect(list.checkVisibility()).toBe(true);
		render('Not sent.');
		await settled();
		expect(list.checkVisibility()).toBe(true);
	});

	it('has the merged files ready for a listener on the input event', async () => {
		const { host, input } = await mount({ multiple: true });
		choose(input, file('a.txt'));
		const seen = vi.fn();
		host.addEventListener('input', () => seen(host.files.map(({ name }) => name)));
		choose(input, file('b.txt'));

		expect(seen).toHaveBeenCalledExactlyOnceWith(['a.txt', 'b.txt']);
	});

	it('refuses a dropped file of another type or above the limit, and says why', async () => {
		const { host, input, names, message } = await mount({ multiple: true, accept: '.txt', maxSize: 1000 });
		const rejected = vi.fn();
		host.addEventListener('rui-file-reject', (event) => rejected((event as CustomEvent).detail.rejected));
		choose(input, file('a.exe'), file('big.txt', 1001), file('b.txt'));

		expect(names()).toEqual(['b.txt']);
		expect([...input.files!].map(({ name }) => name)).toEqual(['b.txt']);
		expect(message()).toBe('a.exe is not an accepted type. big.txt is larger than 1 kB.');
		expect(rejected.mock.calls[0][0].map(({ reason }: { reason: string }) => reason)).toEqual(['type', 'size']);
	});

	it('removes a file by keyboard, tells the form, and moves focus to the next file, then the input', async () => {
		const { host, input, names } = await mount({ multiple: true });
		choose(input, file('a.txt'), file('b.txt'));
		const changed = vi.fn();
		host.addEventListener('change', changed);
		const remove = () => [...host.querySelectorAll<HTMLElement>('[data-file-remove]')];
		expect(remove()[0].getAttribute('aria-label')).toBe('Remove a.txt');

		remove()[0].focus();
		await userEvent.keyboard('{Enter}');
		expect(names()).toEqual(['b.txt']);
		expect(changed).toHaveBeenCalledOnce();
		expect(document.activeElement).toBe(remove()[0]);

		await userEvent.keyboard('{Enter}');
		expect(input.files).toHaveLength(0);
		expect(document.activeElement).toBe(input);
	});

	it('shows how far an upload is and why it failed, and moves focus when it is tried again', async () => {
		let end!: { report: (percent: number | null) => void; reject: (error: unknown) => void };
		const upload: AttachmentUpload = (_, { report }) => {
			return new Promise((_resolve, reject) => (end = { report, reject }));
		};
		const text = (error: unknown) => (error as Error).message;
		const { host, input } = await mount({ upload, uploadTexts: { error: text } });
		const said = () =>
			[...document.querySelectorAll('[role="status"], [aria-live]')].map((node) => node.textContent).join('');
		await settled();
		choose(input, file('a.txt'));
		end.report(40);
		await settled();
		expect(host.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('40');
		expect(said()).toBe('');

		end.reject(new Error('The connection was lost.'));
		await settled();
		expect(host.querySelector('[role="progressbar"]')).toBeNull();
		expect(host.querySelector('.rui-attachment')!.textContent).toContain('The connection was lost.');
		await expect.poll(said).toBe('a.txt: The connection was lost.');

		await userEvent.click(host.querySelector('[aria-label="Try again: a.txt"]')!);
		expect(host.querySelector('[role="progressbar"]')).not.toBeNull();
		expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove a.txt');
	});

	it('says nothing about an upload when the files travel in the form', async () => {
		const { host, input } = await mount();
		choose(input, file('a.txt'));
		expect(host.querySelector('.rui-attachment')!.hasAttribute('data-state')).toBe(false);
	});

	it('empties with a native reset', async () => {
		const { container, input, names } = await mount();
		choose(input, file('a.txt'));
		container.querySelector('form')!.reset();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(names()).toEqual([]);
	});

	it('drops the message about a refused file with a reset, unless the app holds it back or refuses another', async () => {
		const { container, input, message } = await mount({ maxSize: 5 });
		const form = container.querySelector('form')!;
		const reset = async () => {
			form.reset();
			await new Promise((resolve) => setTimeout(resolve, 0));
		};
		choose(input, file('big.zip', 9));
		expect(message()).toContain('big.zip is larger than');

		form.addEventListener('reset', (event) => event.preventDefault(), { once: true });
		await reset();
		expect(message()).toContain('big.zip is larger than');

		await reset();
		expect(message()).toBe('');

		form.reset();
		choose(input, file('other.zip', 9));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(message()).toContain('other.zip is larger than');
	});

	it('drops the message about a refused file with a reset in a shadow root', async () => {
		const outer = document.createElement('div');
		document.body.append(outer);
		const shadow = outer.attachShadow({ mode: 'open' });
		createRoot(shadow as unknown as HTMLElement).render(
			<form>
				<RuiFileUpload name="docs" maxSize={5} />
			</form>,
		);
		await settled();
		choose(shadow.querySelector('input')!, file('big.zip', 9));
		const message = shadow.querySelector('[role="status"]')!;
		expect(message.textContent).toContain('big.zip is larger than');
		shadow.querySelector('form')!.reset();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(message.textContent).toBe('');
	});

	it('follows its form for the message about a refused file when it moves to another one', async () => {
		const { container, host, input, message } = await mount({ maxSize: 5 });
		const old = container.querySelector('form')!;
		choose(input, file('big.zip', 9));
		const next = document.createElement('form');
		container.append(next);
		next.append(host);
		await settled();
		const reset = async (form: HTMLFormElement) => {
			form.reset();
			await new Promise((resolve) => setTimeout(resolve, 0));
		};
		await reset(old);
		expect(message()).toContain('big.zip is larger than');
		await reset(next);
		expect(message()).toBe('');
	});

	it('shows that files are over the drop area, and nothing else', async () => {
		const { host } = await mount();
		const area = host.querySelector<HTMLElement>('[data-ref="dropzone"]')!;
		const drag = (type: string, setup?: (transfer: DataTransfer) => void) => {
			const dataTransfer = new DataTransfer();
			setup?.(dataTransfer);
			area.dispatchEvent(new DragEvent(type, { bubbles: true, dataTransfer }));
			return area.hasAttribute('data-dragging');
		};

		expect(drag('dragenter', (transfer) => transfer.setData('text/plain', 'word'))).toBe(false);
		expect(drag('dragenter', (transfer) => transfer.items.add(file('a.txt')))).toBe(true);
		expect(drag('dragleave')).toBe(false);
	});

	it('is one control of a field: labelled, required and read as a list of files', async () => {
		const submitted = vi.fn();
		const { container, input } = await mountView(
			<RuiForm onSubmit={submitted}>
				<RuiField>
					<RuiLabel>Attachments</RuiLabel>
					<RuiFileUpload name="docs" multiple required>
						Drop files here
					</RuiFileUpload>
				</RuiField>
				<button type="submit">Send</button>
			</RuiForm>,
		);
		const send = container.querySelector<HTMLElement>('button[type="submit"]')!;
		expect([...input.labels!].map((label) => label.textContent!.trim())).toContain('Attachments');

		await userEvent.click(send);
		await vi.waitFor(() => expect(input.getAttribute('aria-invalid')).toBe('true'));
		expect(submitted).not.toHaveBeenCalled();

		choose(input, file('a.txt'), file('b.txt'));
		await userEvent.click(send);
		await vi.waitFor(() => expect(submitted).toHaveBeenCalledOnce());
		expect(submitted.mock.calls[0][0].docs.map(({ name }: File) => name)).toEqual(['a.txt', 'b.txt']);
	});

	it('gives a form what the uploads gave, once they are done', async () => {
		const submitted = vi.fn();
		const ends: ((value: string) => void)[] = [];
		const { container, host, input } = await mountView(
			<RuiForm onSubmit={submitted}>
				<RuiField>
					<RuiLabel>Attachments</RuiLabel>
					<RuiFieldError />
					<RuiFileUpload name="docs" multiple upload={() => new Promise((resolve) => ends.push(resolve))}>
						Drop files here
					</RuiFileUpload>
				</RuiField>
				<button type="submit">Send</button>
			</RuiForm>,
		);
		const send = container.querySelector<HTMLElement>('button[type="submit"]')!;
		choose(input, file('a.txt'));
		await userEvent.click(send);
		await vi.waitFor(() => expect(container.textContent).toContain('a.txt is not uploaded yet.'));
		expect(submitted).not.toHaveBeenCalled();

		ends[0]('key-a');
		await vi.waitFor(() => expect(container.textContent).not.toContain('a.txt is not uploaded yet.'));
		await userEvent.click(send);
		await vi.waitFor(() => expect(submitted).toHaveBeenCalledOnce());
		expect(submitted.mock.calls[0][0].docs).toEqual(['key-a']);
		expect(host.files).toHaveLength(1);
		expect(ends).toHaveLength(1);
	});
});
