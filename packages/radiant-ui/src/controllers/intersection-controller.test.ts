import { afterEach, describe, expect, it, vi } from 'vitest';
import { IntersectionController, createIntersectionController } from './intersection-controller';
import { block, frames, scrollerWithTarget } from './viewport.fixture';

describe('IntersectionController', () => {
	afterEach(() => {
		document.body.replaceChildren();
		vi.unstubAllGlobals();
	});

	it('starts false, always reports the first time and then follows scrolling', async () => {
		const { scroller, target } = scrollerWithTarget(1000);
		const onChange = vi.fn();
		const controller = new IntersectionController({ getTargets: () => [target], onChange });

		controller.attach();
		expect(controller.intersecting).toBe(false);
		await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
		expect(onChange.mock.calls[0]![0]).toBe(false);
		expect(onChange.mock.calls[0]![1][0].target).toBe(target);

		scroller.scrollTop = 1000;
		await vi.waitFor(() => expect(controller.intersecting).toBe(true));
		expect(onChange.mock.lastCall![0]).toBe(true);
		controller.destroy();
	});

	it('is true while any target is in view', async () => {
		const near = block(10);
		const { target: far } = scrollerWithTarget(1000);
		const onChange = vi.fn();
		const controller = new IntersectionController({ getTargets: () => [far, null, near], onChange });

		controller.attach();
		await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
		expect(controller.intersecting).toBe(true);

		near.style.display = 'none';
		await vi.waitFor(() => expect(controller.intersecting).toBe(false));
		controller.destroy();
	});

	it('is false with no targets and says nothing', async () => {
		const onChange = vi.fn();
		const controller = new IntersectionController({ getTargets: () => [null], onChange });

		controller.attach();
		await frames();
		expect(controller.intersecting).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	it('reports false when attached again with no targets after it was in view', async () => {
		let targets: Element[] = [block(10)];
		const onChange = vi.fn();
		const controller = new IntersectionController({ getTargets: () => targets, onChange });
		controller.attach();
		await vi.waitFor(() => expect(controller.intersecting).toBe(true));
		onChange.mockClear();

		targets = [];
		controller.attach();

		expect(onChange).toHaveBeenCalledExactlyOnceWith(false, []);
		controller.destroy();
	});

	it('reads targets and options again when attached again', async () => {
		const first = block(10);
		const { target: second } = scrollerWithTarget(1000);
		let current = first;
		let rootMargin = '0px';
		const onChange = vi.fn();
		const controller = new IntersectionController({
			getTargets: () => [current],
			getOptions: () => ({ rootMargin, scrollMargin: rootMargin }),
			onChange,
		});

		controller.attach();
		await vi.waitFor(() => expect(controller.intersecting).toBe(true));
		onChange.mockClear();
		controller.attach();
		await frames();
		expect(onChange).not.toHaveBeenCalled();

		current = second;
		controller.attach();
		await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
		expect(controller.intersecting).toBe(false);

		rootMargin = '2000px';
		controller.attach();
		await vi.waitFor(() => expect(controller.intersecting).toBe(true));
		controller.destroy();
	});

	it('resets without a call on destroy', async () => {
		const target = block(10);
		const onChange = vi.fn();
		const controller = new IntersectionController({ getTargets: () => [target], onChange });
		controller.attach();
		await vi.waitFor(() => expect(controller.intersecting).toBe(true));
		onChange.mockClear();

		controller.destroy();
		target.style.display = 'none';
		await frames();

		expect(controller.intersecting).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	it('counts everything as in view where there is no IntersectionObserver', () => {
		vi.stubGlobal('IntersectionObserver', undefined);
		const onChange = vi.fn();
		const target = block(10);
		const controller = new IntersectionController({ getTargets: () => [target], onChange });

		controller.attach();
		controller.attach();

		expect(controller.intersecting).toBe(true);
		expect(onChange).toHaveBeenCalledExactlyOnceWith(true, []);
	});

	it('is bound to a host by its factory', async () => {
		const connected: Array<() => void> = [];
		const cleanup: Array<() => void> = [];
		const target = block(10);
		const controller = createIntersectionController(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			{ getTargets: () => [target], onChange: () => {} },
		);

		connected.forEach((callback) => callback());
		await vi.waitFor(() => expect(controller.intersecting).toBe(true));
		cleanup.forEach((callback) => callback());
		expect(controller.intersecting).toBe(false);
	});
});
