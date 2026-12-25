import '@ecopages/radiant/client/install-hydrator';
import type { JsxRenderable } from '@ecopages/jsx';
import { createRoot, hydrate } from '@ecopages/jsx/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { ModalController } from '../../../controllers/modal-controller';
import { RuiConversation } from '../conversation/conversation';
import { RuiMessage, RuiMessageBubble } from '../message/message';
import './attachment.css';
import {
	RuiAttachment,
	RuiAttachmentActions,
	RuiAttachmentContent,
	RuiAttachmentGroup,
	RuiAttachmentTitle,
	RuiAttachmentTrigger,
	type RuiAttachmentProps,
} from './attachment';

/** Real SSR output written by `attachment.ssr.test.tsx`. */
const fixtures = import.meta.glob<string>('./__snapshots__/attachment.hydration/*.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});

describe('RuiAttachment', () => {
	afterEach(() => document.body.replaceChildren());

	function mount() {
		const container = document.createElement('div');
		document.body.append(container);
		return { container, root: createRoot(container) };
	}

	it('opens from anywhere on the card, except from its buttons', async () => {
		const { container, root } = mount();
		const open = vi.fn();
		const remove = vi.fn();
		root.render(
			<RuiAttachment name="plan.pdf" state="error">
				<RuiAttachmentContent>
					<RuiAttachmentTitle>
						<RuiAttachmentTrigger on:click={open}>plan.pdf</RuiAttachmentTrigger>
					</RuiAttachmentTitle>
				</RuiAttachmentContent>
				<RuiAttachmentActions>
					<button type="button" on:click={remove}>
						Remove
					</button>
				</RuiAttachmentActions>
			</RuiAttachment>,
		);
		const card = container.querySelector<HTMLElement>('.rui-attachment')!;
		await userEvent.click(card, { position: { x: 3, y: 3 } });
		expect(open).toHaveBeenCalledOnce();

		await userEvent.click(container.querySelector('.rui-attachment__actions button')!);
		expect(remove).toHaveBeenCalledOnce();
		expect(open).toHaveBeenCalledOnce();
	});

	describe('reading out', () => {
		const heard: string[] = [];
		const REGION = '[aria-live="polite"], [role="status"]';
		const observer = new MutationObserver((records) => {
			const regions = records.map(({ target }) => (target as Element).closest?.(REGION)?.textContent);
			heard.push(...regions.filter((text) => !!text).map(String));
		});
		/** Longer than two gaps of the announcer, which waits a second one after its region was replaced. */
		const said = async () => {
			await new Promise((resolve) => setTimeout(resolve, 250));
			return heard.splice(0);
		};

		/** @remarks The page announcer outlives a test, so a message of the test before is let out first. */
		beforeEach(async () => {
			await said();
			observer.observe(document.body, { childList: true, subtree: true });
			return () => observer.disconnect();
		});

		it('says an outcome with the file name, and nothing for each step of the progress', async () => {
			const { container, root } = mount();
			const render = (props: Partial<Pick<RuiAttachmentProps, 'state' | 'progress' | 'stateText'>>) =>
				root.render(<RuiAttachment name="plan.pdf" {...props} />);
			render({ state: 'waiting' });
			for (const progress of [0, 50, 100]) render({ state: 'uploading', progress });
			expect(container.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('100');
			expect(await said()).toEqual([]);

			render({ state: 'error', stateText: 'The connection was lost.' });
			expect(await said()).toEqual(['plan.pdf: The connection was lost.']);
			render({ state: 'error', stateText: 'The connection was lost.' });
			expect(await said()).toEqual([]);

			render({ state: 'uploading' });
			await said();
			render({ state: 'done' });
			expect(await said()).toEqual(['plan.pdf: Uploaded']);
		});

		it('says every outcome that arrives with its attachment', async () => {
			mount().root.render([
				<RuiAttachment name="plan.pdf" state="done" />,
				<RuiAttachment name="kiln.png" state="error" />,
				<RuiAttachment name="old.pdf" />,
			]);
			const [all, ...others] = await said();
			expect(all).toContain('plan.pdf: Uploaded');
			expect(all).toContain('kiln.png: Not uploaded');
			expect(all).not.toContain('old.pdf');
			expect(others).toEqual([]);
		});

		it('says nothing for a page of the server without its view', async () => {
			const { container } = mount();
			container.innerHTML = fixtures['./__snapshots__/attachment.hydration/plain.html']!;
			expect(container.querySelector('.rui-attachment')).not.toBeNull();
			expect(await said()).toEqual([]);
		});

		it('says nothing when the page of the server hydrates, and says what changes there later', async () => {
			const { container, root } = mount();
			container.innerHTML = fixtures['./__snapshots__/attachment.hydration/hydrate.html']!;
			const card = container.querySelector('.rui-attachment');
			hydrate(<RuiAttachment name="plan.pdf" state="error" />, container);
			expect(await said()).toEqual([]);
			root.render(<RuiAttachment name="plan.pdf" state="done" />);
			expect(await said()).toEqual(['plan.pdf: Uploaded']);
			expect(container.querySelector('.rui-attachment')).toBe(card);
		});

		it('says nothing again for an attachment that is taken out and put back', async () => {
			const { container, root } = mount();
			root.render(<RuiAttachment name="plan.pdf" state="done" />);
			expect(await said()).toHaveLength(1);
			container.remove();
			await said();
			document.body.append(container);
			expect(await said()).toEqual([]);
		});

		it('is heard while a modal dialog is open, and after it closes', async () => {
			mount().root.render(<RuiAttachment name="plan.pdf" state="done" />);
			await said();
			const dialog = document.createElement('dialog');
			document.body.append(dialog);
			dialog.showModal();
			createRoot(dialog).render(<RuiAttachment name="kiln.png" state="done" />);
			expect(await said()).toEqual(['kiln.png: Uploaded']);
			expect(dialog.querySelector('[aria-live="polite"]')!.textContent).toBe('kiln.png: Uploaded');

			dialog.remove();
			mount().root.render(<RuiAttachment name="map.png" state="done" />);
			expect(await said()).toEqual(['map.png: Uploaded']);
			expect(document.querySelectorAll(REGION)).toHaveLength(1);
		});

		it('is heard behind a dialog of the kit, which leaves the page inert', async () => {
			const { container, root } = mount();
			root.render(<RuiAttachment name="plan.pdf" state="uploading" />);
			const surface = document.createElement('div');
			surface.innerHTML = '<button type="button">Close</button>';
			document.body.append(surface);
			await said();
			const modal = new ModalController({
				getSurface: () => surface,
				getFocusable: () => [surface.querySelector('button')!],
				onEscape: () => {},
			});
			modal.attach();
			expect(container.inert).toBe(true);
			root.render(<RuiAttachment name="plan.pdf" state="done" />);
			expect(await said()).toEqual(['plan.pdf: Uploaded']);
			expect(document.querySelector(REGION)!.closest('[inert]')).toBeNull();
			modal.destroy();
		});

		it('is heard after a navigation that replaced the page around it', async () => {
			const { container, root } = mount();
			root.render(<RuiAttachment name="plan.pdf" state="uploading" />);
			await said();
			document.body.replaceChildren(container);
			root.render(<RuiAttachment name="plan.pdf" state="done" />);
			expect(await said()).toEqual(['plan.pdf: Uploaded']);
		});

		it("says nothing for files that enter the reader's own older message with their outcome", async () => {
			const { root } = mount();
			const render = (...files: string[]) =>
				root.render(
					<RuiConversation label="Studio">
						<RuiMessage key="mine" own>
							{files.length > 0 ? (
								files.map((name) => <RuiAttachment key={name} name={name} state="done" />)
							) : (
								<textarea aria-label="Edit" />
							)}
						</RuiMessage>
					</RuiConversation>,
				);
			render('plan.pdf');
			await said();
			render();
			expect(await said()).toEqual([]);
			render('plan.pdf');
			expect(await said()).toEqual([]);
			render('plan.pdf', 'map.png');
			expect(await said()).toEqual([]);
		});

		it('leaves a new message to its conversation, and says what changes in it later', async () => {
			const { root } = mount();
			const render = (...states: RuiAttachmentProps['state'][]) =>
				root.render(
					<RuiConversation label="Studio">
						{states.map((state, index) => (
							<RuiMessage key={index}>
								<RuiAttachment name={`plan-${index}.pdf`} state={state} />
							</RuiMessage>
						))}
					</RuiConversation>,
				);
			render('done');
			expect(await said()).toEqual([]);
			render('done', 'uploading');
			expect(await said()).toEqual(['plan-1.pdf']);
			render('done', 'error');
			expect(await said()).toEqual(['plan-1.pdf: Not uploaded']);
		});

		it("says the outcomes in the reader's own new message, and none of the history", async () => {
			const { root } = mount();
			const render = (count: number) =>
				root.render(
					<RuiConversation label="Studio">
						{Array.from({ length: count }, (_, index) => (
							<RuiMessage key={index} own>
								<RuiMessageBubble>Look</RuiMessageBubble>
								<RuiAttachment name={`plan-${index}.pdf`} state="error" />
								<RuiAttachment name={`map-${index}.png`} state="done" />
								<RuiAttachment name={`note-${index}.txt`} state="uploading" />
							</RuiMessage>
						))}
					</RuiConversation>,
				);
			render(1);
			expect(await said()).toEqual([]);
			render(2);
			expect(await said()).toEqual(['plan-1.pdf: Not uploaded. map-1.png: Uploaded']);
		});

		it("says the outcome in the reader's own message that comes with a reply, or above a typing row", async () => {
			const { root } = mount();
			const own = (id: string) => (
				<RuiMessage key={id} own>
					<RuiAttachment name={`${id}.pdf`} state="error" />
				</RuiMessage>
			);
			const other = (id: string, streaming = false) => (
				<RuiMessage key={id} streaming={streaming}>
					<RuiMessageBubble>{id}</RuiMessageBubble>
				</RuiMessage>
			);
			const render = (...messages: JsxRenderable[]) =>
				root.render(<RuiConversation label="Studio">{messages}</RuiConversation>);
			render(other('one'));
			await said();
			render(other('one'), own('two'), other('three'));
			expect(await said()).toEqual(['two.pdf: Not uploaded. three']);

			const history = [other('one'), own('two'), other('three')];
			render(...history, other('typing', true));
			expect(await said()).toEqual([]);
			render(...history, own('four'), other('typing', true));
			expect(await said()).toEqual(['four.pdf: Not uploaded']);
		});

		it("says the outcome in the reader's own first message of a new chat, and none of a history that fills it", async () => {
			const { root } = mount();
			const render = (...ids: string[]) =>
				root.render(
					<RuiConversation label="Studio">
						{ids.map((id) => (
							<RuiMessage key={id} own>
								<RuiAttachment name={`${id}.pdf`} state="error" />
							</RuiMessage>
						))}
					</RuiConversation>,
				);
			render();
			await said();
			render('first');
			expect(await said()).toEqual(['first.pdf: Not uploaded']);

			render();
			await said();
			render('one', 'two', 'three');
			expect(await said()).toEqual(['three.pdf: Not uploaded']);
		});

		it("says an outcome that comes later to a file without a state in the reader's own message", async () => {
			const { root } = mount();
			const render = (state?: RuiAttachmentProps['state']) =>
				root.render(
					<RuiConversation label="Studio">
						<RuiMessage key="mine" own>
							<RuiAttachment name="plan.pdf" state={state} />
						</RuiMessage>
					</RuiConversation>,
				);
			render();
			await said();
			render('error');
			expect(await said()).toEqual(['plan.pdf: Not uploaded']);
			render('done');
			expect(await said()).toEqual(['plan.pdf: Uploaded']);
		});
	});

	it('wraps a long name in a narrow row, so all of it can be read', () => {
		const { container, root } = mount();
		container.style.cssText = 'display: flex; flex-wrap: wrap; inline-size: 240px';
		root.render(
			<RuiAttachmentGroup>
				<RuiAttachment as="li" name="schedule-of-the-very-large-kiln-in-the-yard-2026.pdf" />
			</RuiAttachmentGroup>,
		);
		const card = container.querySelector('.rui-attachment')!;
		expect(card.getBoundingClientRect().right).toBeLessThanOrEqual(container.getBoundingClientRect().right);
		const title = container.querySelector('.rui-attachment__title')!;
		expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
	});

	it('wraps a long reason inside the card', () => {
		const { container, root } = mount();
		const width = (stateText: string) => {
			root.render(<RuiAttachment name="plan.pdf" state="error" stateText={stateText} />);
			return container.querySelector('.rui-attachment')!.getBoundingClientRect().width;
		};
		expect(
			width('The server refused this file because it is not one of the types it takes, so choose another.'),
		).toBe(width('Lost.'));
	});
});
