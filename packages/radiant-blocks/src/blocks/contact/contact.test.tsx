import { createRoot } from '@ecopages/jsx/client';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/alert/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/field/styles.css';
import '@ecopages/radiant-ui/input/styles.css';
import '@ecopages/radiant-ui/label/styles.css';
import '@ecopages/radiant-ui/textarea/styles.css';
import { afterEach, describe, expect, it } from 'vitest';
import { page as screen, userEvent } from 'vitest/browser';
import type { JsxRenderable } from '@ecopages/jsx';
import './contact.css';
import { RbContact, RbContactField, RbContactForm, type RbContactPresetProps } from './contact';

const labels = {
	action: '#send',
	nameLabel: 'Name',
	emailLabel: 'Email',
	messageLabel: 'Message',
	submitLabel: 'Send',
} satisfies RbContactPresetProps;

describe('RbContact', () => {
	afterEach(() => document.body.replaceChildren());

	/** Renders, then keeps the markup only, as a browser with no script would have it. */
	function mountStill(view: JsxRenderable, width = 600) {
		const source = document.createElement('div');
		createRoot(source).render(view);
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		container.innerHTML = source.innerHTML;
		document.body.append(container);
		return container;
	}

	/** What the browser would send, read as it sends it, without leaving the test page. */
	function sent(form: HTMLFormElement) {
		const posts: { method: string; action: string | null; data: [string, FormDataEntryValue][] }[] = [];
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			posts.push({
				method: form.method,
				action: form.getAttribute('action'),
				data: [...new FormData(form)],
			});
		});
		return posts;
	}

	it('is filled in and sent by the browser alone, with the extra fields', async () => {
		const container = mountStill(
			<RbContact {...labels} fields={<input type="hidden" name="from" value="home" />} />,
		);
		const posts = sent(container.querySelector('form')!);

		await userEvent.fill(screen.getByRole('textbox', { name: 'Name' }), 'A reader');
		await userEvent.fill(screen.getByRole('textbox', { name: 'Email' }), 'reader@example.com');
		await userEvent.fill(screen.getByRole('textbox', { name: 'Message' }), 'Hello');
		await userEvent.click(screen.getByRole('button', { name: 'Send' }));

		expect(posts).toEqual([
			{
				method: 'post',
				action: '#send',
				data: [
					['name', 'A reader'],
					['email', 'reader@example.com'],
					['message', 'Hello'],
					['from', 'home'],
				],
			},
		]);
	});

	it('is not sent while a field is empty or the address is not one', async () => {
		const container = mountStill(<RbContact {...labels} />);
		const posts = sent(container.querySelector('form')!);
		const send = screen.getByRole('button', { name: 'Send' });

		await userEvent.click(send);
		await userEvent.fill(screen.getByRole('textbox', { name: 'Name' }), 'A reader');
		await userEvent.fill(screen.getByRole('textbox', { name: 'Email' }), 'reader');
		await userEvent.fill(screen.getByRole('textbox', { name: 'Message' }), 'Hello');
		await userEvent.click(send);

		expect(posts).toEqual([]);
	});

	it('focuses a control from its label, and goes through the form in order with the Tab key', async () => {
		const container = mountStill(<RbContact {...labels} />);
		for (const label of container.querySelectorAll('label')) {
			await userEvent.click(label);
			expect(document.activeElement).toBe(label.control);
		}

		container.querySelector('input')!.focus();
		const reached: (string | null)[] = [];
		for (let stop = 0; stop < 3; stop += 1) {
			await userEvent.tab();
			reached.push(document.activeElement!.getAttribute('name') ?? document.activeElement!.textContent);
		}
		expect(reached).toEqual(['email', 'message', 'Send']);
	});

	it('takes the ids of its controls from its own, so two forms do not share a label', () => {
		const container = mountStill(
			<div>
				<RbContact {...labels} />
				<RbContact {...labels} id="repair" />
			</div>,
		);
		expect(Array.from(container.querySelectorAll('label'), ({ htmlFor }) => htmlFor)).toEqual([
			'contact-name',
			'contact-email',
			'contact-message',
			'repair-name',
			'repair-email',
			'repair-message',
		]);
	});

	it('adds no space for hidden fields, or for a trap taken out of the flow', () => {
		const height = (fields?: JsxRenderable) => {
			const container = mountStill(<RbContact {...labels} fields={fields} />);
			const { height } = container.querySelector('form')!.getBoundingClientRect();
			container.remove();
			return height;
		};
		const bare = height();
		expect(height(<input type="hidden" name="from" value="home" />)).toBe(bare);
		expect(
			height(
				<div style="position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden">
					<input name="website" tabindex={-1} aria-label="Leave empty" />
				</div>,
			),
		).toBe(bare);
	});

	it.each(['start', 'center'] as const)('does not stretch a button written straight in the form, %s', (align) => {
		const container = mountStill(
			<RbContact align={align}>
				<RbContactForm action="#send">
					<RbContactField id="email" name="email" label="Email" />
					<RuiButton type="submit">Send</RuiButton>
				</RbContactForm>
			</RbContact>,
		);
		const form = container.querySelector('form')!.getBoundingClientRect();
		const button = container.querySelector('button')!.getBoundingClientRect();
		expect(button.width).toBeLessThan(form.width / 2);
		const fromStart = button.left - form.left;
		const fromEnd = form.right - button.right;
		expect(Math.abs(fromStart - fromEnd) < 1).toBe(align === 'center');
	});

	it('posts even when a caller asks for get, so a message never lands in an address', () => {
		const container = mountStill(
			<RbContact>
				<RbContactForm action="#send" method="get">
					<input aria-label="Message" name="message" />
				</RbContactForm>
			</RbContact>,
		);
		expect(container.querySelector('form')!.method).toBe('post');
	});

	it('fills in what was typed again and ties each error to its field', () => {
		const container = mountStill(
			<RbContact
				{...labels}
				error="Not sent."
				values={{ name: 'Sam', email: 'sam@example', message: '</textarea><b>bold</b>' }}
				errors={{ email: 'Missing its ending.' }}
			/>,
		);
		const email = container.querySelector<HTMLInputElement>('input[name="email"]')!;

		expect(container.querySelector<HTMLInputElement>('input[name="name"]')!.value).toBe('Sam');
		expect(container.querySelector('textarea')!.value).toBe('</textarea><b>bold</b>');
		expect(container.querySelector('b')).toBeNull();
		expect(email.getAttribute('aria-invalid')).toBe('true');
		expect(document.getElementById(email.getAttribute('aria-describedby')!)!.textContent).toBe(
			'Missing its ending.',
		);
		expect(container.querySelector('.rb-contact__status')!.getAttribute('role')).toBe('alert');
	});

	it('announces good news politely, and draws no status without one', () => {
		const sentNews = mountStill(<RbContact {...labels} status="Sent." />);
		expect(sentNews.querySelector('.rb-contact__status')!.getAttribute('role')).toBe('status');
		expect(mountStill(<RbContact {...labels} />).querySelector('.rb-contact__status')).toBeNull();
	});

	it('fits a narrow place', () => {
		const word = 'Unbreakablylongwordwithoutasinglespaceinit';
		const container = mountStill(<RbContact {...labels} title={word} status={word} />, 280);
		expect(container.querySelector('section')!.scrollWidth).toBeLessThanOrEqual(280);
	});
});
