import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	DeferredContentController,
	createDeferredContentController,
	type DeferredContentControllerConfig,
} from './deferred-content-controller';
import { frames, scrollerWithTarget } from './viewport.fixture';

const controllers: DeferredContentController[] = [];

/**
 * A target `before` px down a 100px scroller, whose content is a button of `height` px that the component keeps.
 */
function mount(
	before: number,
	{ height = 80, ...config }: Partial<DeferredContentControllerConfig> & { height?: number } = {},
) {
	const { scroller, target } = scrollerWithTarget(before);
	target.style.height = '';
	const content = document.createElement('button');
	content.style.cssText = `display: block; height: ${height}px; padding: 0; border: 0;`;
	const onChange = vi.fn((built: boolean) => target.replaceChildren(...(built ? [content] : [])));
	const controller = new DeferredContentController({
		getTarget: () => target,
		estimate: () => 60,
		margin: '50px',
		onChange,
		...config,
	});
	controllers.push(controller);
	const scrollTo = async (top: number) => {
		scroller.scrollTop = top;
		await frames();
	};
	return { scroller, target, content, onChange, controller, scrollTo };
}

describe('DeferredContentController', () => {
	afterEach(() => {
		controllers.splice(0).forEach((controller) => controller.destroy());
		document.body.replaceChildren();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('builds within the margin of a scrolling ancestor and removes when far, keeping the last height', async () => {
		const { target, content, onChange, controller, scrollTo } = mount(1000);
		controller.attach();
		await frames();
		expect(controller.built).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
		expect(target.offsetHeight).toBe(60);

		await scrollTo(870);
		expect(controller.built).toBe(true);
		expect(content.isConnected).toBe(true);
		expect(target.style.minHeight).toBe('');
		expect(target.offsetHeight).toBe(80);

		await scrollTo(0);
		expect(controller.built).toBe(false);
		expect(content.isConnected).toBe(false);
		expect(target.offsetHeight).toBe(80);

		await scrollTo(1000);
		expect(target.firstChild).toBe(content);
	});

	it('reports removal while the content can still be measured', async () => {
		let measured = 0;
		const { target, controller, scrollTo } = mount(0, {
			onChange: (built) => {
				if (built) target.textContent = 'content';
				else measured = target.firstChild ? target.offsetHeight : 0;
			},
		});
		controller.attach();
		await frames();
		await scrollTo(1000);
		expect(measured).toBeGreaterThan(0);
	});

	it('keeps the place until late content has a height', async () => {
		const { target, controller } = mount(0, { onChange: () => {} });
		controller.attach();
		await frames();
		expect(controller.built).toBe(true);
		expect(target.offsetHeight).toBe(60);

		const late = document.createElement('div');
		target.append(late);
		await frames();
		expect(target.offsetHeight).toBe(60);

		late.style.height = '20px';
		await vi.waitFor(() => expect(target.offsetHeight).toBe(20));
	});

	it('keeps content that holds the focus until the focus leaves', async () => {
		const { content, controller, scrollTo } = mount(0);
		controller.attach();
		await frames();
		content.focus({ preventScroll: true });
		await scrollTo(1000);
		expect(controller.built).toBe(true);

		content.blur();
		await vi.waitFor(() => expect(controller.built).toBe(false));
	});

	it('keeps pressed content until the press ends', async () => {
		const { scroller, target, controller } = mount(0, {
			onChange: (built) => {
				target.innerHTML = built ? '<div style="height: 80px">press</div>' : '';
			},
		});
		controller.attach();
		await frames();
		const press = userEvent.click(target.firstElementChild!, { delay: 600 }).then(() => {});
		await vi.waitFor(() => expect(target.matches(':active')).toBe(true));
		scroller.scrollTop = 1000;
		await frames(5);
		expect(target.matches(':active')).toBe(true);
		expect(controller.built).toBe(true);

		await press;
		await vi.waitFor(() => expect(controller.built).toBe(false));
	});

	/** A switched tab leaves `activeElement` in place while `:focus-within` no longer matches, which is stubbed here. */
	it('keeps focused content while the window has lost focus', async () => {
		const { target, content, controller, scrollTo } = mount(0);
		controller.attach();
		await frames();
		content.focus({ preventScroll: true });

		const matches = target.matches.bind(target);
		vi.spyOn(target, 'matches').mockImplementation((selector) => !selector.includes(':focus') && matches(selector));
		content.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
		await scrollTo(1000);

		expect(controller.built).toBe(true);
	});

	it('holds the place of content that was still loading when its element moved', async () => {
		const { target, controller } = mount(0, { estimate: () => 400, onChange: () => {} });
		controller.attach();
		await frames();

		controller.destroy();
		document.body.append(target);
		controller.attach();
		await frames();
		expect(target.offsetHeight).toBe(400);

		target.textContent = 'arrived';
		await vi.waitFor(() => expect(target.offsetHeight).toBeLessThan(400));
	});

	it('holds the place while something in the target is busy, and forgets the height of a placeholder', async () => {
		const placeholder = document.createElement('div');
		placeholder.setAttribute('aria-busy', 'true');
		placeholder.style.height = '20px';
		const { target, controller, scrollTo } = mount(0, {
			onChange: (built) => target.replaceChildren(...(built ? [placeholder] : [])),
		});
		controller.attach();
		await frames();
		expect(target.offsetHeight).toBe(60);

		await scrollTo(1000);
		expect(controller.built).toBe(false);
		expect(target.offsetHeight).toBe(60);

		await scrollTo(0);
		placeholder.removeAttribute('aria-busy');
		await vi.waitFor(() => expect(target.offsetHeight).toBe(20));
	});

	it('holds the place while the target itself is busy', async () => {
		const { target, controller } = mount(0, {
			onChange: () => {
				target.setAttribute('aria-busy', 'true');
				target.textContent = 'loading';
			},
		});
		controller.attach();
		await frames();
		expect(target.offsetHeight).toBe(60);

		target.removeAttribute('aria-busy');
		await vi.waitFor(() => expect(target.offsetHeight).toBeLessThan(60));
	});

	it.each([
		['a child without a box', '<div style="display: contents"><div style="height: 20px"></div></div>', 20],
		['only absolute content', '<div style="position: absolute; height: 20px">menu</div>', 60],
	])('takes the height from %s as it would be laid out', async (_, html, height) => {
		const { target, controller } = mount(0, {
			onChange: () => {
				target.innerHTML = html;
			},
		});
		controller.attach();
		await frames(5);

		expect(target.offsetHeight).toBe(height);
	});

	it('stops observing mutations once the content has a height', async () => {
		const Observer = window.MutationObserver;
		let reports = 0;
		vi.stubGlobal(
			'MutationObserver',
			class extends Observer {
				constructor(callback: MutationCallback) {
					super((records, observer) => {
						reports += 1;
						callback(records, observer);
					});
				}
			},
		);
		const { target, controller } = mount(0);
		controller.attach();
		await frames();
		reports = 0;

		target.append('more');
		await frames();

		expect(reports).toBe(0);
	});

	it.each([
		['before attach()', false],
		['before a move', true],
	])('keeps a build() asked for %s', async (_, isMoved) => {
		const { target, content, controller } = mount(1000);
		if (isMoved) {
			controller.attach();
			await frames();
			controller.build();
			controller.destroy();
			document.body.style.height = '6000px';
			target.style.marginTop = '5000px';
			document.body.append(target);
		} else {
			controller.build();
		}

		controller.attach();
		await frames();

		expect(controller.built).toBe(true);
		expect(content.isConnected).toBe(true);
		document.body.style.height = '';
	});

	it('keeps content with an open popover until it closes', async () => {
		const popover = document.createElement('div');
		popover.popover = 'manual';
		const { target, controller, scrollTo } = mount(0, {
			onChange: (built) => target.replaceChildren(...(built ? ['text', popover] : [])),
		});
		controller.attach();
		await frames();
		popover.showPopover();
		await scrollTo(1000);
		expect(controller.built).toBe(true);

		popover.hidePopover();
		await vi.waitFor(() => expect(controller.built).toBe(false));
	});

	it('asks shouldKeep again on refresh()', async () => {
		let keep = true;
		const { controller, scrollTo } = mount(0, { shouldKeep: () => keep });
		controller.attach();
		await frames();
		await scrollTo(1000);
		expect(controller.built).toBe(true);

		keep = false;
		expect(controller.built).toBe(true);
		controller.refresh();
		expect(controller.built).toBe(false);
	});

	it('builds at once on build() and removes when the target next goes out of range', async () => {
		const { content, controller, scrollTo } = mount(1000);
		controller.attach();
		await frames();
		controller.build();
		expect(content.isConnected).toBe(true);
		await frames();
		expect(controller.built).toBe(true);

		await scrollTo(1000);
		await scrollTo(0);
		expect(controller.built).toBe(false);
	});

	it('stays built while the element is moved, and follows where it went', async () => {
		const { target, onChange, controller, scrollTo } = mount(0);
		controller.attach();
		await frames();
		onChange.mockClear();

		controller.destroy();
		document.body.append(target);
		controller.attach();
		expect(controller.built).toBe(true);
		await frames();
		expect(onChange).not.toHaveBeenCalled();

		await scrollTo(0);
		target.style.marginTop = '5000px';
		await vi.waitFor(() => expect(controller.built).toBe(false));
	});

	it('puts the inline styles back on destroy and attaches nothing to a null target', async () => {
		const { target, controller } = mount(1000);
		target.style.minHeight = '5px';
		controller.attach();
		expect(target.style.minHeight).toBe('60px');
		controller.destroy();
		expect(target.style.minHeight).toBe('5px');
		expect(target.style.boxSizing).toBe('');

		const onChange = vi.fn();
		const empty = new DeferredContentController({ getTarget: () => null, estimate: () => 1, onChange });
		empty.attach();
		empty.build();
		expect(onChange).not.toHaveBeenCalled();
	});

	it('builds at once where there is no IntersectionObserver', () => {
		vi.stubGlobal('IntersectionObserver', undefined);
		const { content, controller } = mount(1000);
		controller.attach();
		expect(content.isConnected).toBe(true);
	});

	it('is bound to a host by its factory', async () => {
		const connected: Array<() => void> = [];
		const cleanup: Array<() => void> = [];
		const { target } = scrollerWithTarget(0);
		const controller = createDeferredContentController(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			{ getTarget: () => target, estimate: () => 60, onChange: () => {} },
		);
		connected.forEach((callback) => callback());
		await vi.waitFor(() => expect(controller.built).toBe(true));
		cleanup.forEach((callback) => callback());
		expect(target.style.minHeight).toBe('');
	});
});
