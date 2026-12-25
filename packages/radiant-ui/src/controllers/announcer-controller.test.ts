import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnnouncerController, DEFAULT_ANNOUNCER_GAP_MS, createAnnouncerController } from './announcer-controller';

describe('AnnouncerController', () => {
	let container: HTMLElement;

	beforeEach(() => {
		vi.useFakeTimers();
		container = document.createElement('div');
		document.body.append(container);
	});

	afterEach(() => {
		vi.useRealTimers();
		container.remove();
	});

	const polite = () => container.querySelector<HTMLElement>('[aria-live="polite"]');
	const assertive = () => container.querySelector<HTMLElement>('[aria-live="assertive"]');

	function watch(node: HTMLElement): string[] {
		const seen: string[] = [];
		const observer = new MutationObserver(() => seen.push(node.textContent ?? ''));
		observer.observe(node, { childList: true, characterData: true, subtree: true });
		return seen;
	}

	it('inserts two empty, hidden, atomic regions on prepare, once', () => {
		const announcer = new AnnouncerController({ getContainer: () => container, className: 'announcer' });
		announcer.prepare();
		announcer.prepare();

		expect(container.querySelectorAll('[aria-live]')).toHaveLength(2);
		for (const region of [polite(), assertive()]) {
			expect(region?.textContent).toBe('');
			expect(region?.getAttribute('aria-atomic')).toBe('true');
			expect(region?.className).toBe('announcer');
			expect(region?.style.position).toBe('absolute');
		}
		expect(assertive()?.hasAttribute('data-assertive')).toBe(true);
		announcer.destroy();
	});

	it('uses the regions that a view wrote, and leaves them there', () => {
		container.innerHTML =
			'<p>Text</p><span data-live-region="polite"></span><span data-live-region="assertive"></span>';
		const children = [...container.children];
		const [, authored] = children;
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.prepare();
		announcer.announce('Saved');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);

		expect([...container.children]).toEqual(children);
		expect(polite()).toBe(authored);
		expect(authored.textContent).toBe('Saved');
		expect(polite()?.style.position).toBe('absolute');

		announcer.destroy();
		expect([...container.children]).toEqual(children);
		expect(authored.textContent).toBe('');
	});

	it('moves to the regions of a view that replaced them before the message is written', () => {
		const regions = '<span data-live-region="polite"></span><span data-live-region="assertive"></span>';
		container.innerHTML = regions;
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.announce('Saved');
		container.innerHTML = regions;
		vi.advanceTimersByTime(2 * DEFAULT_ANNOUNCER_GAP_MS);

		expect(container.children).toHaveLength(2);
		expect(polite()?.textContent).toBe('Saved');
		announcer.destroy();
	});

	it('gives its place to the regions of a view that arrive later', () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.prepare();
		container.insertAdjacentHTML(
			'beforeend',
			'<span data-live-region="polite"></span><span data-live-region="assertive"></span>',
		);
		const authored = [...container.querySelectorAll('[data-live-region]')];
		announcer.announce('Saved');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);
		expect([...container.children]).toEqual(authored);
		expect(authored[0].textContent).toBe('Saved');
	});

	it('leaves a region that arrives during the gap empty for another gap', () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.announce('Saved');
		container.innerHTML = '<span data-live-region="polite"></span><span data-live-region="assertive"></span>';
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);
		expect(polite()?.textContent).toBe('');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);
		expect(polite()?.textContent).toBe('Saved');
	});

	it('leaves its own region empty for another gap when it is put back late in the first', () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.announce('Saved');
		const own = polite();
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS - 5);
		container.replaceChildren();
		announcer.prepare();
		expect(polite()).toBe(own);

		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);
		expect(polite()?.textContent).toBe('');
		vi.advanceTimersByTime(5);
		expect(polite()?.textContent).toBe('Saved');
		announcer.destroy();
	});

	it('puts its own region back without the last message', () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.announce('Saved');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);
		expect(polite()?.textContent).toBe('Saved');

		container.replaceChildren();
		announcer.prepare();
		expect(polite()?.textContent).toBe('');
		announcer.destroy();
	});

	it('announces a repeated message twice by clearing the region first', async () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.prepare();
		const seen = watch(polite() as HTMLElement);

		announcer.announce('Saved');
		await vi.advanceTimersByTimeAsync(DEFAULT_ANNOUNCER_GAP_MS);
		announcer.announce('Saved');
		await vi.advanceTimersByTimeAsync(DEFAULT_ANNOUNCER_GAP_MS);

		expect(seen).toEqual(['Saved', '', 'Saved']);
		announcer.destroy();
	});

	it('joins messages sent within one gap into one announcement', () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.prepare();

		announcer.announce('First saved');
		announcer.announce('Second saved!');
		announcer.announce('Third saved');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);

		expect(polite()?.textContent).toBe('First saved. Second saved! Third saved');
		announcer.destroy();
	});

	it('announces an assertive message from its own region', () => {
		const announcer = new AnnouncerController({ getContainer: () => container, gap: 50 });

		announcer.announce('Save failed', { assertive: true });
		vi.advanceTimersByTime(50);

		expect(assertive()?.textContent).toBe('Save failed');
		expect(polite()?.textContent).toBe('');
		announcer.destroy();
	});

	it('announces nothing without a container, and removes both regions and pending messages on destroy', () => {
		const empty = new AnnouncerController({ getContainer: () => null });
		empty.announce('Lost');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);
		expect(document.querySelector('[aria-live]')).toBeNull();

		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.announce('Pending');
		announcer.destroy();
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);

		expect(container.querySelector('[aria-live]')).toBeNull();
	});

	it('writes into the container again when its children were replaced during the gap', () => {
		const announcer = new AnnouncerController({ getContainer: () => container });
		announcer.announce('3 results');
		container.replaceChildren();

		vi.advanceTimersByTime(2 * DEFAULT_ANNOUNCER_GAP_MS);

		expect(polite()?.textContent).toBe('3 results');
		announcer.destroy();
	});

	it('announces nothing once getContainer returns null, even with regions in place', () => {
		let current: HTMLElement | null = container;
		const announcer = new AnnouncerController({ getContainer: () => current });
		announcer.prepare();
		current = null;

		announcer.announce('Saved');
		vi.advanceTimersByTime(DEFAULT_ANNOUNCER_GAP_MS);

		expect(polite()?.textContent).toBe('');
		announcer.destroy();
	});

	it('createAnnouncerController destroys on cleanup', () => {
		const cleanups: (() => void)[] = [];
		const announcer = createAnnouncerController(
			{ registerConnectedCallback: () => {}, registerCleanupCallback: (callback) => cleanups.push(callback) },
			{ getContainer: () => container },
		);
		announcer.prepare();
		expect(container.querySelectorAll('[aria-live]')).toHaveLength(2);

		for (const cleanup of cleanups) cleanup();

		expect(container.querySelector('[aria-live]')).toBeNull();
	});
});
