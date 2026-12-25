import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	StickToBottomController,
	createStickToBottomController,
	type StickToBottomState,
} from './stick-to-bottom-controller';

const ITEM_HEIGHT = 40;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

function mount(count: number) {
	const scroller = document.createElement('div');
	scroller.style.cssText = 'height: 100px; overflow-y: auto;';
	const content = document.createElement('ol');
	content.style.cssText = 'margin: 0; padding: 0; list-style: none;';
	scroller.append(content);
	document.body.append(scroller);
	const item = (label: string) => {
		const li = document.createElement('li');
		li.style.height = `${ITEM_HEIGHT}px`;
		li.textContent = label;
		return li;
	};
	for (let index = 0; index < count; index += 1) {
		content.append(item(`Item ${index}`));
	}
	const states: StickToBottomState[] = [];
	const controller = new StickToBottomController({
		getScroller: () => scroller,
		getContent: () => content,
		onState: (state) => states.push(state),
	});
	return { scroller, content, item, states, controller, max: () => scroller.scrollHeight - scroller.clientHeight };
}

/** Scrolls as a reader would and waits for the scroll event the controller reads. */
async function scrollTo(scroller: HTMLElement, top: number): Promise<void> {
	const scrolled = new Promise((resolve) => scroller.addEventListener('scroll', resolve, { once: true }));
	scroller.scrollTop = top;
	await scrolled;
}

describe('StickToBottomController', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	it('scrolls to the end on attach and stays pinned as items are appended', async () => {
		const { scroller, content, item, controller, max, states } = mount(5);

		controller.attach();
		expect(scroller.scrollTop).toBe(max());
		expect(states).toEqual([{ following: true, atBottom: true, unseen: 0 }]);

		content.append(item('New'), item('Newer'));
		await frame();
		expect(scroller.scrollTop).toBe(max());
		expect(controller.state).toEqual({ following: true, atBottom: true, unseen: 0 });

		controller.destroy();
	});

	it('stays pinned while the last item grows, as streamed text does', async () => {
		const { scroller, content, controller, max } = mount(5);
		controller.attach();
		const before = scroller.scrollTop;

		(content.lastElementChild as HTMLElement).style.height = `${ITEM_HEIGHT * 3}px`;
		await frame();
		expect(scroller.scrollTop).toBe(before + ITEM_HEIGHT * 2);
		expect(scroller.scrollTop).toBe(max());

		controller.destroy();
	});

	it('lets go on a scroll up and counts the items appended after it', async () => {
		const { scroller, content, item, controller, states } = mount(5);
		controller.attach();

		await scrollTo(scroller, 0);
		expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 0 });

		content.append(item('New'), item('Newer'));
		await frame();
		expect(scroller.scrollTop).toBe(0);
		expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 2 });
		expect(states.at(-1)).toEqual({ following: false, atBottom: false, unseen: 2 });

		controller.destroy();
	});

	it('lets go when the reader scrolled up before content arrives in the same task', async () => {
		const { scroller, content, item, controller, max } = mount(10);
		controller.attach();
		const reading = max() - 100;

		scroller.scrollTop = reading;
		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(reading);
		expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 1 });

		controller.destroy();
	});

	it('counts each item of a batch at the end, in whatever order it came, and none that moved', async () => {
		const { scroller, content, item, controller } = mount(10);
		controller.attach();
		await scrollTo(scroller, 40);

		const last = item('Last');
		content.append(last);
		last.before(item('Second'));
		content.prepend(item('Earlier'));
		await frame();
		expect(controller.state.unseen).toBe(2);

		content.append(content.children[3]!);
		await frame();
		expect(controller.state.unseen).toBe(2);

		controller.destroy();
	});

	it('keeps following when removing an item clamps the position to the new end', async () => {
		const { scroller, content, item, controller, max } = mount(10);
		controller.attach();

		content.lastElementChild!.remove();
		await frame();
		expect(controller.state.following).toBe(true);

		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(max());
		expect(controller.state.unseen).toBe(0);

		controller.destroy();
	});

	it('adds up small scrolls up when content arrives before the last scroll event', async () => {
		const { scroller, content, item, controller, max } = mount(10);
		controller.attach();
		await scrollTo(scroller, max() - 10);
		expect(controller.state.following).toBe(true);
		const reading = max() - 20;

		scroller.scrollTop = reading;
		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(reading);
		expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 1 });

		controller.destroy();
	});

	it('stays pinned when an item grows by padding, and pins at once in a smooth-scrolling scroller', async () => {
		const scroller = document.createElement('ul');
		scroller.style.cssText = 'height: 100px; overflow-y: auto; margin: 0; padding: 0; scroll-behavior: smooth;';
		for (let index = 0; index < 5; index += 1) {
			const li = document.createElement('li');
			li.style.height = `${ITEM_HEIGHT}px`;
			scroller.append(li);
		}
		document.body.append(scroller);
		const end = () => scroller.scrollHeight - scroller.clientHeight;
		const controller = new StickToBottomController({ getScroller: () => scroller });
		controller.attach();
		expect(scroller.scrollTop).toBe(end());
		await frame();

		(scroller.lastElementChild as HTMLElement).style.paddingBottom = '40px';
		await frame();
		expect(scroller.scrollTop).toBe(end());

		controller.destroy();
	});

	it('keeps following on a scroll up that stays within the threshold', async () => {
		const { scroller, content, item, controller, max } = mount(5);
		controller.attach();

		await scrollTo(scroller, max() - 10);
		expect(controller.state.following).toBe(true);

		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(max());

		controller.destroy();
	});

	it('lets go within the default threshold when a smaller threshold is set', async () => {
		const { scroller, content } = mount(5);
		const controller = new StickToBottomController({
			getScroller: () => scroller,
			getContent: () => content,
			threshold: 4,
		});
		controller.attach();
		const end = scroller.scrollTop;

		await scrollTo(scroller, end - 10);
		expect(controller.state).toMatchObject({ following: false, atBottom: false });

		controller.destroy();
	});

	it('follows again after scrollToBottom, with unseen cleared', async () => {
		const { scroller, content, item, controller, max } = mount(5);
		controller.attach();
		await scrollTo(scroller, 0);
		content.append(item('New'));
		await frame();

		controller.scrollToBottom();
		expect(scroller.scrollTop).toBe(max());
		expect(controller.state).toEqual({ following: true, atBottom: true, unseen: 0 });

		content.append(item('Newer'));
		await frame();
		expect(scroller.scrollTop).toBe(max());

		controller.destroy();
	});

	it('follows again when the reader scrolls back down to the end', async () => {
		const { scroller, content, item, controller, max } = mount(5);
		controller.attach();
		await scrollTo(scroller, 0);
		content.append(item('New'));
		await frame();

		await scrollTo(scroller, max());
		expect(controller.state).toEqual({ following: true, atBottom: true, unseen: 0 });

		controller.destroy();
	});

	it('keeps the visible item in place when items are prepended or change size above it', async () => {
		const { scroller, content, item, controller } = mount(10);
		controller.attach();
		await scrollTo(scroller, ITEM_HEIGHT * 4);
		const visible = content.children[4]!;
		const top = () => visible.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
		const before = top();

		content.prepend(item('Older'), item('Oldest'));
		await frame();
		expect(top()).toBe(before);
		expect(scroller.scrollTop).toBe(ITEM_HEIGHT * 6);
		expect(controller.state.unseen).toBe(0);

		(content.children[1] as HTMLElement).style.height = `${ITEM_HEIGHT * 2}px`;
		await frame();
		expect(top()).toBe(before);
		expect(controller.state.following).toBe(false);

		controller.destroy();
	});

	it('stops following on release() without scrolling', async () => {
		const { scroller, content, item, controller } = mount(5);
		controller.attach();
		const before = scroller.scrollTop;

		controller.release();
		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(before);
		expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 1 });

		controller.destroy();
	});

	it('follows when the content fits without scrolling', async () => {
		const { content, controller } = mount(5);
		controller.attach();
		controller.release();

		content.replaceChildren();
		await frame();
		expect(controller.state).toEqual({ following: true, atBottom: true, unseen: 0 });

		controller.destroy();
	});

	it('sets overflow-anchor while attached, restores it and stops on destroy, and tolerates repeated calls', async () => {
		const { scroller, content, item, controller } = mount(5);
		scroller.style.overflowAnchor = 'auto';
		const onState = vi.fn();
		const repeated = new StickToBottomController({
			getScroller: () => scroller,
			getContent: () => content,
			onState,
		});

		repeated.attach();
		repeated.attach();
		expect(scroller.style.overflowAnchor).toBe('none');
		expect(onState).toHaveBeenCalledTimes(1);

		repeated.destroy();
		repeated.destroy();
		expect(scroller.style.overflowAnchor).toBe('auto');
		const before = scroller.scrollTop;
		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(before);
		expect(() => repeated.scrollToBottom()).not.toThrow();
		expect(() => repeated.release()).not.toThrow();

		controller.destroy();
	});

	it('is bound to a host by its factory', async () => {
		const { scroller, content, item } = mount(5);
		const connected: Array<() => void> = [];
		const cleanup: Array<() => void> = [];
		createStickToBottomController(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			{ getScroller: () => scroller, getContent: () => content },
		);
		expect(scroller.scrollTop).toBe(0);

		connected.forEach((callback) => callback());
		expect(scroller.scrollTop).toBe(scroller.scrollHeight - scroller.clientHeight);

		cleanup.forEach((callback) => callback());
		const before = scroller.scrollTop;
		content.append(item('New'));
		await frame();
		expect(scroller.scrollTop).toBe(before);
	});

	it('watches the scroller own children when no content is given', async () => {
		const scroller = document.createElement('ul');
		scroller.style.cssText = 'height: 100px; overflow-y: auto; margin: 0; padding: 0;';
		for (let index = 0; index < 5; index += 1) {
			const li = document.createElement('li');
			li.style.height = `${ITEM_HEIGHT}px`;
			scroller.append(li);
		}
		document.body.append(scroller);
		const controller = new StickToBottomController({ getScroller: () => scroller });
		controller.attach();

		(scroller.lastElementChild as HTMLElement).style.height = `${ITEM_HEIGHT * 2}px`;
		await frame();
		expect(scroller.scrollTop).toBe(scroller.scrollHeight - scroller.clientHeight);

		controller.destroy();
	});

	describe('while the reader works in a control inside', () => {
		function mountWithControls() {
			const mounted = mount(10);
			const [first, second, outside] = ['First', 'Second', 'Outside'].map((label) => {
				const input = document.createElement('input');
				input.setAttribute('aria-label', label);
				return input;
			}) as [HTMLInputElement, HTMLInputElement, HTMLInputElement];
			mounted.content.lastElementChild!.replaceChildren(first, second);
			mounted.scroller.tabIndex = 0;
			document.body.append(outside);
			mounted.controller.attach();
			return { ...mounted, first, second, outside };
		}

		it('leaves them in place, and counts what arrives', async () => {
			const { scroller, content, item, controller, max, first, second } = mountWithControls();
			await userEvent.click(first);
			const reading = scroller.scrollTop;
			expect(reading).toBe(max());

			await userEvent.keyboard('Lis');
			content.append(item('New'));
			await frame();
			await userEvent.tab();
			expect(document.activeElement).toBe(second);
			(content.lastElementChild as HTMLElement).style.height = `${ITEM_HEIGHT * 3}px`;
			await frame();
			expect(scroller.scrollTop).toBe(reading);
			expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 1 });

			controller.destroy();
		});

		it('follows again when they leave the control at the end, and not when they leave it above', async () => {
			const { scroller, content, item, controller, max, first, outside } = mountWithControls();
			first.focus();
			outside.focus();
			content.append(item('New'));
			await frame();
			expect(scroller.scrollTop).toBe(max());

			first.focus({ preventScroll: true });
			const reading = scroller.scrollTop;
			content.append(item('Newer'));
			await frame();
			outside.focus();
			content.append(item('Newest'));
			await frame();
			expect(scroller.scrollTop).toBe(reading);
			expect(controller.state.following).toBe(false);

			controller.destroy();
		});

		it('follows again when the control they were in at the end is removed', async () => {
			const { scroller, content, item, controller, max, first } = mountWithControls();
			first.focus();
			content.lastElementChild!.replaceChildren('Sent');
			await frame();
			content.append(item('New'));
			await frame();
			expect(scroller.scrollTop).toBe(max());

			controller.destroy();
		});

		it('stays in place when they scroll to the end with the control still focused', async () => {
			const { scroller, content, item, controller, max, first } = mountWithControls();
			first.focus();
			content.append(item('New'));
			await frame();
			await scrollTo(scroller, max());
			expect(controller.state).toEqual({ following: false, atBottom: true, unseen: 0 });
			const reading = scroller.scrollTop;

			content.append(item('Newer'));
			await frame();
			expect(scroller.scrollTop).toBe(reading);
			expect(controller.state.unseen).toBe(1);

			controller.destroy();
		});

		it('follows on scrollToBottom(), until they go to another control', async () => {
			const { scroller, content, item, controller, max, first, second } = mountWithControls();
			first.focus();
			controller.scrollToBottom();
			content.append(item('New'));
			await frame();
			expect(scroller.scrollTop).toBe(max());

			second.focus({ preventScroll: true });
			const reading = scroller.scrollTop;
			content.append(item('Newer'));
			await frame();
			expect(scroller.scrollTop).toBe(reading);

			controller.destroy();
		});

		it('keeps following after scrollToBottom() when the window loses focus and gets it back', async () => {
			const { scroller, content, item, controller, max, first } = mountWithControls();
			first.focus();
			controller.scrollToBottom();
			first.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
			first.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
			content.append(item('New'));
			await frame();
			expect(document.activeElement).toBe(first);
			expect(scroller.scrollTop).toBe(max());

			controller.destroy();
		});

		it('stops again when they come back to the control they were in at scrollToBottom()', async () => {
			const { scroller, content, item, controller, first, outside } = mountWithControls();
			first.focus();
			controller.scrollToBottom();
			outside.focus();
			first.focus({ preventScroll: true });
			const reading = scroller.scrollTop;
			content.append(item('New'));
			await frame();
			expect(scroller.scrollTop).toBe(reading);

			controller.destroy();
		});

		it('leaves them in place in an embedded page, which sends no focus event, and follows once they left', async () => {
			const { scroller, content, item, controller, max, outside } = mountWithControls();
			const embedded = document.createElement('iframe');
			embedded.style.cssText = 'display: block; height: 60px; border: 0';
			const loaded = new Promise((resolve) => embedded.addEventListener('load', resolve, { once: true }));
			embedded.srcdoc = '<button>Play</button>';
			content.lastElementChild!.replaceChildren(embedded);
			(content.lastElementChild as HTMLElement).style.height = 'auto';
			await loaded;
			await frame();
			const focusIn = vi.fn();
			scroller.addEventListener('focusin', focusIn);
			embedded.contentDocument!.querySelector('button')!.focus();
			expect(document.activeElement).toBe(embedded);
			expect(focusIn).not.toHaveBeenCalled();
			const reading = scroller.scrollTop;
			expect(reading).toBe(max());

			content.append(item('New'));
			await frame();
			content.append(item('Newer'));
			await frame();
			expect(scroller.scrollTop).toBe(reading);
			expect(controller.state).toEqual({ following: false, atBottom: false, unseen: 2 });

			controller.scrollToBottom();
			content.append(item('Newest'));
			await frame();
			expect(scroller.scrollTop).toBe(max());

			outside.focus();
			content.append(item('Last'));
			await frame();
			expect(scroller.scrollTop).toBe(max());

			controller.destroy();
		});

		it('keeps following while the scroller itself has focus', async () => {
			const { scroller, content, item, controller, max } = mountWithControls();
			scroller.focus();
			content.append(item('New'));
			await frame();
			expect(scroller.scrollTop).toBe(max());

			controller.destroy();
		});

		it('does not move them when it attaches after they started', async () => {
			const { scroller, content, item, controller, first } = mountWithControls();
			controller.destroy();
			first.focus();
			scroller.scrollTop = 0;
			controller.attach();
			content.append(item('New'));
			await frame();
			expect(scroller.scrollTop).toBe(0);

			controller.destroy();
		});
	});
});
