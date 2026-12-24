import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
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

	it('says the outcome with the file name, and nothing for each step of the progress', async () => {
		const { container, root } = mount();
		const render = (props: Partial<Pick<RuiAttachmentProps, 'state' | 'progress' | 'stateText'>>) =>
			root.render(<RuiAttachment name="plan.pdf" {...props} />);
		render({ state: 'waiting' });
		const region = container.querySelector('[role="status"]')!;
		const said: string[] = [];
		const observer = new MutationObserver(() => said.push(region.textContent ?? ''));
		observer.observe(region, { childList: true, characterData: true, subtree: true });

		for (const progress of [0, 20, 40, 60, 80, 100]) render({ state: 'uploading', progress });
		await Promise.resolve();
		expect(container.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('100');
		expect(said).toEqual([]);

		render({ state: 'error', stateText: 'The connection was lost.' });
		await Promise.resolve();
		expect(said).toEqual(['plan.pdf: The connection was lost.']);

		render({ state: 'uploading' });
		render({ state: 'done' });
		await Promise.resolve();
		expect(said.at(-1)).toBe('plan.pdf: Uploaded');
		expect(container.querySelector('[role="status"]')).toBe(region);
		observer.disconnect();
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
