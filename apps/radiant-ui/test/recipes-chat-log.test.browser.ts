import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test, vi } from 'vitest';
import '@ecopages/radiant-ui/themes/default';
import '../src/components/primitive-example/primitive-example.css';
import '../src/content/components/recipes/chat-log.css';
import { syncExamples } from '../src/components/primitive-example/mount-example';
import { EARLIER, EARLIER_PAGE, INCOMING, WORD_DELAY } from '../src/content/components/recipes/chat-log.data';
import { mountForm, trackListeners, type Form } from './mount-recipe';
import { fakeTimers, once, until, untilFrame } from './until';

const parts = (root: HTMLElement) => ({
	scroller: root.querySelector<HTMLElement>('[data-scroller]')!,
	log: root.querySelector('ol')!,
	jump: root.querySelector<HTMLButtonElement>('[data-jump]')!,
	earlier: root.querySelector<HTMLButtonElement>('[data-earlier]')!,
	receive: root.querySelector<HTMLButtonElement>('[data-receive]')!,
	input: root.querySelector('input')!,
});
const end = (scroller: HTMLElement) => scroller.scrollHeight - scroller.clientHeight;
const atEnd = (scroller: HTMLElement) => expect(end(scroller) - scroller.scrollTop).toBeLessThan(1);
const streamed = (log: HTMLElement) => expect(log.querySelector('[aria-busy]')).toBeNull();

async function scrollTo(scroller: HTMLElement, top: number): Promise<void> {
	const scrolled = once(scroller, 'scroll');
	scroller.scrollTop = top;
	await scrolled;
}

afterEach(() => {
	vi.useRealTimers();
	document.body.innerHTML = '';
	syncExamples();
});

describe.each<Form>(['plain', 'radiant'])('chat log, %s form', (form) => {
	test('opens at the newest message and follows a reply as it streams in', async () => {
		const { scroller, log, receive } = parts(await mountForm('chat-log', form));
		atEnd(scroller);

		receive.click();
		expect(log.lastElementChild!.getAttribute('aria-busy')).toBe('true');
		await until(() => streamed(log));
		expect(log.lastElementChild!.textContent).toBe(INCOMING[0]);
		await untilFrame(() => atEnd(scroller));
	});

	test('holds still when scrolled up, counts what arrives, and jumps back to follow again', async () => {
		const root = await mountForm('chat-log', form);
		const { scroller, log, jump, receive } = parts(root);
		expect(jump.hidden).toBe(true);

		await scrollTo(scroller, 0);
		expect(jump.hidden).toBe(false);
		expect(jump.textContent).toBe('Jump to latest');

		receive.click();
		await until(() => expect(jump.textContent).toBe('1 new message'));
		receive.click();
		await until(() => streamed(log));
		expect(jump.textContent).toBe('2 new messages');
		expect(scroller.scrollTop).toBe(0);

		await userEvent.click(jump);
		await untilFrame(() => atEnd(scroller));
		await until(() => expect(jump.hidden).toBe(true));
		expect(document.activeElement).toBe(scroller);

		receive.click();
		await until(() => streamed(log));
		await untilFrame(() => atEnd(scroller));
	});

	test('keeps the message being read in place when earlier messages load above it', async () => {
		const { scroller, log, earlier } = parts(await mountForm('chat-log', form));
		await scrollTo(scroller, 40);
		const reading = log.children[2]!;
		const top = () => reading.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
		const before = top();
		const count = log.children.length;

		earlier.click();
		await untilFrame(() => expect(log.children.length).toBe(count + EARLIER_PAGE));
		expect(top()).toBe(before);
		expect(log.firstElementChild!.textContent).toBe(EARLIER[EARLIER.length - EARLIER_PAGE]!.text);

		earlier.click();
		expect(earlier.disabled).toBe(true);
	});

	test('scrolls to your own message when you send one while scrolled up', async () => {
		const { scroller, log, input } = parts(await mountForm('chat-log', form));
		await scrollTo(scroller, 0);

		await userEvent.type(input, 'On my way{Enter}');
		expect(log.lastElementChild!.textContent).toBe('On my way');
		expect(log.lastElementChild!.getAttribute('data-from')).toBe('me');
		expect(input.value).toBe('');
		await untilFrame(() => atEnd(scroller));
	});

	test('removes every listener and stops a streaming reply when the element leaves, and a fresh copy works', async () => {
		fakeTimers();
		const tracker = trackListeners();
		let root: HTMLElement;
		let reply: Element;
		try {
			root = await mountForm('chat-log', form);
			parts(root).receive.click();
			reply = parts(root).log.lastElementChild!;
			expect(tracker.live().length).toBeGreaterThan(0);
			root.remove();
			syncExamples();
			expect(tracker.live(document, window)).toEqual([]);
			expect(tracker.live(root, ...root.querySelectorAll('*'))).toEqual([]);
		} finally {
			tracker.stop();
		}
		const text = reply.textContent;
		vi.advanceTimersByTime(WORD_DELAY * 20);
		expect(reply.textContent).toBe(text);
		expect(parts(root).scroller.style.overflowAnchor).toBe('');

		const fresh = root.cloneNode(true) as HTMLElement;
		document.body.append(fresh);
		syncExamples();
		const { scroller, log, receive } = parts(fresh);
		await untilFrame(() => expect(scroller.style.overflowAnchor).toBe('none'));
		receive.click();
		vi.advanceTimersByTime(WORD_DELAY * 20);
		expect(log.lastElementChild!.textContent).toBe(INCOMING[0]);
		await untilFrame(() => atEnd(scroller));
	});
});
