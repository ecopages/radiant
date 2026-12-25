import type { JsxRenderable } from '@ecopages/jsx';
import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import './conversation.css';
import { RuiAttachment, RuiAttachmentTitle, RuiAttachmentTrigger } from '../attachment';
import { RuiMessageBubble } from '../message';
import {
	RuiConversation,
	RuiConversationJump,
	RuiConversationJumpText,
	RuiConversationMessages,
	RuiConversationScroller,
	type RuiConversationPresetProps,
} from './conversation';

/** Real SSR output written by `conversation.ssr.test.tsx`. */
const fixtures = import.meta.glob<string>('./__snapshots__/conversation.server/*.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});

const frames = async (count = 3) => {
	for (let index = 0; index < count; index += 1) {
		await new Promise(requestAnimationFrame);
	}
};
/** Longer than the gap the announcer leaves before it writes. */
const announced = () => new Promise((resolve) => setTimeout(resolve, 160));

describe('RuiConversation', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(props: Partial<RuiConversationPresetProps> = {}, count = 20) {
		const container = document.createElement('div');
		document.body.append(container);
		const messages: JsxRenderable = Array.from({ length: count }, (_, index) => (
			<li style="height: 50px; flex: none">Earlier {index}</li>
		));
		createRoot(container).render(
			<RuiConversation label="Support" style="height: 200px" {...props}>
				{messages}
			</RuiConversation>,
		);
		await frames();
		const host = container.querySelector('rui-conversation')!;
		const scroller = host.querySelector<HTMLElement>('[role="log"]')!;
		const list = host.querySelector('ol')!;
		return {
			host,
			scroller,
			list,
			jump: host.querySelector<HTMLButtonElement>('button')!,
			gapToEnd: () => scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop,
			spoken: () =>
				[...host.querySelectorAll('[aria-live="polite"]')].map((region) => region.textContent).join(''),
		};
	}
	function message(text: string, attributes: Record<string, string> = {}) {
		const item = document.createElement('li');
		item.style.flex = 'none';
		for (const [name, value] of Object.entries(attributes)) item.setAttribute(name, value);
		const bubble = document.createElement('div');
		bubble.dataset.messageText = '';
		bubble.textContent = text;
		item.append('Grace', bubble);
		return item;
	}

	it('follows a reply that streams in while the reader is at the end', async () => {
		const { list, gapToEnd, jump } = await mount();
		expect(gapToEnd()).toBeLessThan(2);

		const reply = message('One', { 'aria-busy': 'true' });
		list.append(reply);
		for (let line = 0; line < 12; line += 1) {
			reply.lastElementChild!.append(document.createElement('br'), `Line ${line}`);
			await frames(1);
		}
		await frames();
		expect(gapToEnd()).toBeLessThan(2);
		expect(jump.hidden).toBe(true);
	});

	it('leaves a reader who scrolled up in place, counts what arrives, and returns on request', async () => {
		const { scroller, list, gapToEnd, jump } = await mount();
		scroller.scrollTop = 100;
		await frames();
		expect(jump.hidden).toBe(false);
		expect(jump.textContent).toBe('Jump to latest');

		const reply = message('One', { 'aria-busy': 'true' });
		list.append(reply);
		await frames();
		reply.lastElementChild!.append(document.createElement('br'), 'Two');
		await frames();
		expect(scroller.scrollTop).toBe(100);
		expect(jump.textContent).toBe('1 new');

		await userEvent.click(jump);
		await expect.poll(gapToEnd).toBeLessThan(2);
		await expect.poll(() => jump.hidden).toBe(true);
		expect(document.activeElement).toBe(scroller);
	});

	it('reads a streamed reply out once, when it is complete', async () => {
		const { list, spoken } = await mount();
		const reply = message('Hel', { 'aria-busy': 'true' });
		list.append(reply);
		await announced();
		reply.lastElementChild!.textContent = 'Hello there';
		await announced();
		expect(spoken()).toBe('');

		reply.removeAttribute('aria-busy');
		await announced();
		expect(spoken()).toBe('Hello there');
	});

	it('reads out a whole message that arrives, and not an own, an earlier or a first one', async () => {
		const { list, spoken } = await mount();
		await announced();
		expect(spoken()).toBe('');

		list.append(message('Mine', { 'data-own': '' }));
		list.prepend(message('Old'));
		await announced();
		expect(spoken()).toBe('');

		list.append(message('Theirs'));
		await announced();
		expect(spoken()).toBe('Theirs');
	});

	it('reads every message of a batch in order, whatever order they came in, and not one that moved', async () => {
		const { list, spoken } = await mount();
		await announced();
		const second = message('Second');
		list.append(second);
		second.before(message('First'));
		list.prepend(message('Old'));
		await announced();
		expect(spoken()).toBe('First. Second');

		list.append(list.children[2]);
		await announced();
		expect(spoken()).toBe('First. Second');
	});

	it('reads a message that comes in above a busy row that stays last, and not one above a complete row', async () => {
		const { list, spoken } = await mount();
		const typing = message('Ada is typing', { 'aria-busy': 'true' });
		list.append(typing);
		await announced();
		typing.before(message('Hello'));
		await announced();
		expect(spoken()).toBe('Hello');

		list.children[3].before(message('Old'));
		await announced();
		expect(spoken()).toBe('Hello');
	});

	it('reads only the last message of a history that fills the list, and every one that comes later', async () => {
		const { list, spoken } = await mount({}, 0);
		const history = (chat: string) => Array.from({ length: 50 }, (_, index) => message(`${chat} ${index}`));
		list.append(...history('Old'));
		await announced();
		expect(spoken()).toBe('Old 49');

		const second = message('Second');
		list.append(second);
		second.before(message('First'));
		await announced();
		expect(spoken()).toBe('First. Second');

		list.replaceChildren(...history('Other'));
		await announced();
		expect(spoken()).toBe('Other 49');
	});

	it('reads only the last message when an app shows another chat in the same list', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		const render = (chat: string) =>
			root.render(
				<RuiConversation label="Studio">
					{Array.from({ length: 5 }, (_, index) => (
						<li key={`${chat}-${index}`}>{`${chat} ${index}`}</li>
					))}
				</RuiConversation>,
			);
		render('Ada');
		await announced();
		render('Grace');
		await announced();
		expect(container.querySelector('[aria-live="polite"]')!.textContent).toBe('Grace 4');
	});

	it('leaves reading to the element: the log itself is not live', async () => {
		const { scroller } = await mount();
		expect(scroller.getAttribute('aria-live')).toBe('off');
		expect(scroller.querySelector('[aria-live]')).toBeNull();
	});

	it('starts at the end and keeps its place with messages that are skipped while off screen', async () => {
		const { scroller, list, gapToEnd } = await mount({ skipOffscreen: true }, 300);
		await frames(10);
		expect(getComputedStyle(list.children[0]).contentVisibility).toBe('auto');
		expect(gapToEnd()).toBeLessThan(2);

		scroller.scrollTop -= 4000;
		await frames(5);
		const { top } = scroller.getBoundingClientRect();
		const visible = [...list.children].find((item) => item.getBoundingClientRect().bottom > top)!;
		const before = visible.getBoundingClientRect().top;
		list.append(message('New'));
		await frames(5);
		expect(visible.getBoundingClientRect().top).toBeCloseTo(before, 0);
	});

	it('follows and reads out messages when its parts arrive after it connected', async () => {
		const { host: rendered } = await mount();
		const parts = [...rendered.childNodes].filter(
			(node) => !(node instanceof Element && node.matches('[aria-atomic]')),
		);
		const host = document.createElement('rui-conversation');
		host.className = rendered.className;
		host.style.height = '200px';
		document.body.append(host);
		host.append(...parts);
		await frames();

		host.querySelector('ol')!.append(message('Theirs'));
		await announced();
		const scroller = host.querySelector('[role="log"]')!;
		expect(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop).toBeLessThan(2);
		expect(host.querySelector('[aria-live="polite"]')!.textContent).toBe('Theirs');
	});

	it('uses the live regions of its view when its children arrive later, and keeps none of its own', async () => {
		const host = document.createElement('rui-conversation');
		document.body.append(host);
		await frames();
		const regions = () => [...host.querySelectorAll('[aria-atomic]')];
		expect(regions()).toHaveLength(2);

		const view = document.createElement('div');
		createRoot(view).render(
			<RuiConversation label="Support">
				<li>Earlier</li>
			</RuiConversation>,
		);
		host.append(...view.querySelector('rui-conversation')!.childNodes);
		const authored = [...host.querySelectorAll('[data-live-region]')];
		expect(authored).toHaveLength(2);
		await frames();
		expect(regions()).toEqual(authored);
	});

	it('counts and reads out messages that a re-render adds', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		const render = (messages: string[]) =>
			root.render(
				<RuiConversation label="Support" style="height: 200px">
					{messages.map((text) => (
						<li key={text} style="height: 50px; flex: none">
							{text}
						</li>
					))}
				</RuiConversation>,
			);
		const messages = Array.from({ length: 20 }, (_, index) => `Earlier ${index}`);
		render(messages);
		await frames();
		const host = container.querySelector('rui-conversation')!;
		host.querySelector('[role="log"]')!.scrollTop = 100;
		await frames();

		render([...messages, 'Theirs']);
		await announced();
		expect(host.querySelector('button')!.textContent).toBe('1 new');
		expect(host.querySelector('[aria-live="polite"]')!.textContent).toBe('Theirs');
	});

	describe('in an app that renders again with every piece of a reply', () => {
		async function stream() {
			const container = document.createElement('div');
			document.body.append(container);
			const root = createRoot(container);
			const render = (lines: number, replies = ['reply']) =>
				root.render(
					<RuiConversation label="Support" style="height: 200px">
						{Array.from({ length: 20 }, (_, index) => (
							<li key={`earlier-${index}`} style="height: 50px; flex: none">
								Earlier {index}
							</li>
						))}
						{replies.map((reply) => (
							<li key={reply} aria-busy="true" style="flex: none">
								<input aria-label={reply} />
								{Array.from({ length: lines }, (_, line) => (
									<p>Line {line}</p>
								))}
							</li>
						))}
					</RuiConversation>,
				);
			render(1);
			await frames();
			const host = container.querySelector('rui-conversation')!;
			return {
				render,
				jump: host.querySelector('button')!,
				scroller: host.querySelector<HTMLElement>('[role="log"]')!,
				field: host.querySelector('input')!,
			};
		}

		it('keeps the button, and its count, while the reader is away from the end', async () => {
			const { render, jump, scroller } = await stream();
			expect(jump.hidden).toBe(true);
			scroller.scrollTop = 100;
			await frames();
			expect(jump.hidden).toBe(false);

			for (let lines = 2; lines < 6; lines += 1) {
				render(lines);
				await frames(1);
				expect(jump.hidden).toBe(false);
			}
			render(6, ['reply', 'another']);
			await frames();
			expect(jump.textContent).toBe('1 new');
			render(7, ['reply', 'another']);
			await frames();
			expect(jump.hidden).toBe(false);
			expect(jump.textContent).toBe('1 new');
		});

		it('does not move a reader who types in a form while the reply grows below it', async () => {
			const { render, jump, scroller, field } = await stream();
			await userEvent.click(field);
			const reading = scroller.scrollTop;
			for (const [index, letter] of [...'Lisbon'].entries()) {
				await userEvent.keyboard(letter);
				render(index + 2);
				await frames(1);
			}
			await frames();
			expect(scroller.scrollTop).toBe(reading);
			expect(field.value).toBe('Lisbon');
			expect(document.activeElement).toBe(field);
			expect(jump.hidden).toBe(false);

			await userEvent.click(jump);
			await expect.poll(() => jump.hidden).toBe(true);
			render(12);
			await frames();
			expect(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop).toBeLessThan(2);
		});
	});

	describe('composed of its parts', () => {
		async function compose(first?: JsxRenderable) {
			const container = document.createElement('div');
			document.body.append(container);
			const root = createRoot(container);
			const render = async (jump: JsxRenderable) => {
				root.render(
					<RuiConversation style="height: 200px">
						<RuiConversationScroller label="Support">
							<button type="button">Earlier messages</button>
							<RuiConversationMessages>
								{Array.from({ length: 20 }, (_, index) => (
									<li style="height: 50px; flex: none">Earlier {index}</li>
								))}
							</RuiConversationMessages>
						</RuiConversationScroller>
						{jump}
					</RuiConversation>,
				);
				await frames();
			};
			await render(first);
			const scroller = container.querySelector<HTMLElement>('[role="log"]')!;
			return {
				render,
				scroller,
				list: container.querySelector('ol')!,
				jump: () => container.querySelector<HTMLElement>('[data-ref="jump"]'),
				gapToEnd: () => scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop,
			};
		}

		it('follows with content around the messages, and without a button', async () => {
			const { list, gapToEnd, jump } = await compose();
			expect(gapToEnd()).toBeLessThan(2);
			list.append(message('Theirs'));
			await frames();
			expect(gapToEnd()).toBeLessThan(2);
			expect(jump()).toBeNull();
		});

		it('keeps the icon of a button and names it after what is below', async () => {
			const { scroller, list, jump, gapToEnd } = await compose(
				<RuiConversationJump>
					<svg />
				</RuiConversationJump>,
			);
			expect(jump()!.checkVisibility()).toBe(false);
			scroller.scrollTop = 100;
			await frames();
			expect(jump()!.checkVisibility()).toBe(true);
			expect(jump()!.getAttribute('aria-label')).toBe('Jump to latest');
			list.append(message('Theirs'));
			await frames();
			expect(jump()!.getAttribute('aria-label')).toBe('1 new');
			expect(jump()!.querySelector('svg')).not.toBeNull();

			await userEvent.click(jump()!);
			await expect.poll(gapToEnd).toBeLessThan(2);
		});

		it('writes the text beside the icon where the app asks for it', async () => {
			const { scroller, jump } = await compose(
				<RuiConversationJump>
					<svg />
					<RuiConversationJumpText />
				</RuiConversationJump>,
			);
			scroller.scrollTop = 100;
			await frames();
			expect(jump()!.textContent).toBe('Jump to latest');
			expect(jump()!.hasAttribute('aria-label')).toBe(false);
			expect(jump()!.querySelector('svg')).not.toBeNull();
		});

		it('sets up a button the app adds later', async () => {
			const { render, scroller, jump } = await compose();
			await render(<RuiConversationJump />);
			expect(jump()!.checkVisibility()).toBe(false);
			expect(jump()!.textContent).toBe('Jump to latest');

			await render(null);
			scroller.scrollTop = 100;
			await frames();
			await render(<RuiConversationJump />);
			expect(jump()!.checkVisibility()).toBe(true);
		});

		it('keeps the text the app gives the button', async () => {
			const { scroller, list, jump } = await compose(<RuiConversationJump>Go down</RuiConversationJump>);
			scroller.scrollTop = 100;
			await frames();
			list.append(message('Theirs'));
			await frames();
			expect(jump()!.textContent).toBe('Go down');
			expect(jump()!.hasAttribute('aria-label')).toBe(false);
		});

		it('keeps the name the app gives the button, and takes its own back when the button gets a text', async () => {
			const { render, scroller, jump } = await compose(
				<RuiConversationJump aria-label="Go down">
					<svg />
				</RuiConversationJump>,
			);
			scroller.scrollTop = 100;
			await frames();
			expect(jump()!.getAttribute('aria-label')).toBe('Go down');

			await render(null);
			const icon = (
				<RuiConversationJump>
					<svg />
				</RuiConversationJump>
			);
			await render(icon);
			expect(jump()!.getAttribute('aria-label')).toBe('Jump to latest');
			const text = document.createElement('span');
			text.dataset.ref = 'jump-text';
			jump()!.append(text);
			await frames();
			expect(jump()!.hasAttribute('aria-label')).toBe(false);
			expect(jump()!.textContent).toBe('Jump to latest');
		});

		it('sets up a button that comes later inside another element', async () => {
			const { scroller, jump } = await compose(<div data-actions />);
			const actions = scroller.parentElement!.querySelector('[data-actions]')!;
			createRoot(actions as HTMLElement).render(<RuiConversationJump />);
			await frames();
			expect(jump()!.checkVisibility()).toBe(false);
			expect(jump()!.textContent).toBe('Jump to latest');
		});
	});

	describe('in an app that changes the list', () => {
		async function open() {
			const container = document.createElement('div');
			document.body.append(container);
			const root = createRoot(container);
			const render = async (chat: string | null, count = 20) => {
				root.render(
					<RuiConversation style="height: 200px">
						<RuiConversationScroller label="Support">
							{chat === null ? (
								<p>No messages yet</p>
							) : (
								<RuiConversationMessages key={chat}>
									{Array.from({ length: count }, (_, index) => (
										<li key={index} style="height: 50px; flex: none">
											{chat} {index}
										</li>
									))}
								</RuiConversationMessages>
							)}
						</RuiConversationScroller>
						<RuiConversationJump />
					</RuiConversation>,
				);
				await frames();
			};
			const scroller = () => container.querySelector<HTMLElement>('[role="log"]')!;
			return {
				render,
				scroller,
				jump: () => container.querySelector('button')!,
				gapToEnd: () => scroller().scrollHeight - scroller().clientHeight - scroller().scrollTop,
				spoken: () => container.querySelector('[aria-live="polite"]')!.textContent,
			};
		}

		it('follows, counts and reads out the messages of another chat', async () => {
			const { render, scroller, jump, gapToEnd, spoken } = await open();
			await render('Ada');
			const list = scroller().querySelector('ol')!;
			const other = list.cloneNode(true) as HTMLElement;
			list.replaceWith(other);
			await frames();
			expect(gapToEnd()).toBeLessThan(2);
			other.append(message('Grace'));
			await announced();
			expect(gapToEnd()).toBeLessThan(2);
			expect(spoken()).toBe('Grace');

			scroller().scrollTop = 100;
			await frames();
			expect(jump().hidden).toBe(false);
			other.append(message('Still there?'));
			await frames();
			expect(jump().textContent).toBe('1 new');
		});

		it('reads out the first message of an empty chat whose list is there', async () => {
			const { render, spoken } = await open();
			await render('Ada', 0);
			await render('Ada', 1);
			await announced();
			expect(spoken()).toBe('Ada 0');
		});

		it('takes a list that comes later for history, and reads out what follows', async () => {
			const { render, spoken } = await open();
			await render(null);
			await render('Ada', 1);
			await announced();
			expect(spoken()).toBe('');
			await render('Ada', 2);
			await announced();
			expect(spoken()).toBe('Ada 1');
		});

		it('keeps a line below the messages in view', async () => {
			const { render, scroller, gapToEnd } = await open();
			await render('Ada');
			const line = document.createElement('p');
			line.style.cssText = 'height: 60px; flex: none';
			scroller().append(line);
			await frames();
			expect(gapToEnd()).toBeLessThan(2);
			line.style.height = '90px';
			await frames();
			expect(gapToEnd()).toBeLessThan(2);
		});
	});

	it('reads the files of a message and its text apart from each other, and no buttons', async () => {
		const { list, spoken } = await mount();
		const say = async (content: JsxRenderable) => {
			const item = document.createElement('li');
			createRoot(item).render(content);
			list.append(item);
			await announced();
			return spoken();
		};
		const plan = <RuiAttachment name="plan.pdf" description="2 MB" actions={<button type="button">Open</button>} />;
		expect(await say(plan)).toBe('plan.pdf');
		expect(await say([plan, <RuiMessageBubble>Here it is</RuiMessageBubble>])).toBe('plan.pdf. Here it is');
		const opens = (
			<RuiAttachment name="plan.pdf">
				<RuiAttachmentTitle>
					<RuiAttachmentTrigger on:click={() => {}}>plan.pdf</RuiAttachmentTrigger>
				</RuiAttachmentTitle>
			</RuiAttachment>
		);
		expect(await say([opens, <RuiMessageBubble>Here it is</RuiMessageBubble>])).toBe('plan.pdf. Here it is');
		const plain = [<b>Hel</b>, 'lo', <button type="button">Copy</button>];
		expect(await say(plain)).toBe('Hello');
	});

	it('keeps the words of paragraphs, lines and list items apart', async () => {
		const { list, spoken } = await mount();
		const item = message('');
		item.lastElementChild!.innerHTML =
			'<p>Heat <b>slow</b>ly.</p><p>Then:</p><ul><li>wait</li><li>cool<br>down</li></ul>';
		list.append(item);
		await announced();
		expect(spoken()).toBe('Heat slowly. Then: wait cool down');
	});

	it.each(['text', 'icon'])('keeps the jump button of the page the server sent up to date, with %s', async (kind) => {
		const container = document.createElement('div');
		container.innerHTML = fixtures[`./__snapshots__/conversation.server/${kind}.html`]!;
		document.body.append(container);
		await frames();
		const jump = container.querySelector('[data-ref="jump"]')!;
		const said = () => jump.getAttribute('aria-label') ?? jump.textContent;
		expect(said()).toBe('Zum Ende');
		container.querySelector('[role="log"]')!.scrollTop = 100;
		await frames();
		container.querySelector('ol')!.append(message('Theirs'));
		await frames();
		expect(said()).toBe('1 new');
	});

	it('does not warn about parts that are still to come', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		document.body.append(document.createElement('rui-conversation'));
		await frames();
		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
	});

	it('names what is missing when a conversation has no label and no parts', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiConversation>
				<li>Hello</li>
			</RuiConversation>,
		);
		await frames();
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('`label`'));
		warn.mockRestore();
	});
});
