import { afterEach, describe, expect, it, vi } from 'vitest';
import { withSlowExit } from '../../../controllers/exit-transition.fixture';
import { ListboxPopoverController, createListboxPopoverController } from './listbox-popover-controller';

function createOption(id: string, label: string, hidden = false): HTMLElement {
	const option = document.createElement('div');
	option.setAttribute('role', 'option');
	option.id = id;
	option.textContent = label;
	option.hidden = hidden;
	return option;
}

function createBehavior(options: HTMLElement[] = []) {
	const anchor = document.createElement('div');
	const floating = document.createElement('div');
	const activeHost = document.createElement('button');
	let open = false;

	const behavior = new ListboxPopoverController({
		getAnchor: () => anchor,
		getFloating: () => floating,
		getOpen: () => open,
		getOptions: () => options,
		getActiveDescendantHost: () => activeHost,
		getOptionIdPrefix: () => 'rui-test-option',
	});

	return { anchor, floating, activeHost, behavior, setOpen: (next: boolean) => (open = next) };
}

describe('ListboxPopoverController', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('listens on the document for dismissal only when the owner asks for it', () => {
		const addListener = vi.spyOn(document, 'addEventListener');
		const { behavior } = createBehavior();

		behavior.attach();

		expect(addListener.mock.calls.map(([type]) => type)).not.toContain('pointerdown');
		expect(addListener.mock.calls.map(([type]) => type)).not.toContain('focusout');
		behavior.destroy();
	});

	it('ensures option ids and tracks active-descendant navigation', () => {
		const options = [createOption('', 'One'), createOption('', 'Two')];
		const { behavior, activeHost, setOpen } = createBehavior(options);
		setOpen(true);

		behavior.ensureOptionIds();
		behavior.setActiveOption(1);

		expect(options[1].id).toMatch(/^rui-test-option-/);
		expect(options[1].getAttribute('data-active')).toBe('true');
		expect(activeHost.getAttribute('aria-activedescendant')).toBe(options[1].id);
		expect(behavior.activeOptionIndex).toBe(1);
		expect(behavior.hasVisualFocus).toBe(true);
	});

	it('gives an option that takes the place of another an id of its own', () => {
		const options = [createOption('', 'Rome'), createOption('', 'Paris')];
		const { behavior } = createBehavior(options);
		behavior.ensureOptionIds();
		const [, paris] = options;
		const parisId = paris.id;

		options.splice(0, 2, paris, createOption('', 'Oslo'));
		behavior.ensureOptionIds();

		expect(paris.id).toBe(parisId);
		expect(options[1].id).not.toBe('');
		expect(options[1].id).not.toBe(parisId);
	});

	it('opens on first arrow press when closed', () => {
		const options = [createOption('a', 'One'), createOption('b', 'Two')];
		const { behavior, setOpen } = createBehavior(options);
		const onOpen = vi.fn();

		behavior.moveActive(1, onOpen);

		expect(onOpen).toHaveBeenCalledWith('first');
		expect(setOpen).toBeDefined();
	});

	it('wraps active option movement when open', () => {
		const options = [createOption('a', 'One'), createOption('b', 'Two')];
		const { behavior, setOpen } = createBehavior(options);
		setOpen(true);

		behavior.setActiveOption(1);
		behavior.moveActive(1, vi.fn());

		expect(behavior.activeOptionIndex).toBe(0);
	});

	it('handles shared keyboard interactions through callbacks', () => {
		const options = [createOption('a', 'One')];
		const { behavior, setOpen } = createBehavior(options);
		setOpen(true);
		behavior.setActiveOption(0);

		const onSelectActive = vi.fn();
		const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
		const preventDefault = vi.spyOn(event, 'preventDefault');

		behavior.handleKeydown(event, {
			isOpen: true,
			canUseSpace: true,
			tabSelectsActive: false,
			enterWhenClosed: 'open',
			enterWithoutActive: 'ignore',
			onOpen: vi.fn(),
			onClose: vi.fn(),
			onSelectActive,
		});

		expect(preventDefault).toHaveBeenCalled();
		expect(onSelectActive).toHaveBeenCalled();
	});

	it.each([
		{ tabSelectsActive: true, picks: 1 },
		{ tabSelectsActive: false, picks: 0 },
	])(
		'on Tab picks the active option $picks time(s) and always closes (tabSelectsActive: $tabSelectsActive)',
		({ tabSelectsActive, picks }) => {
			const { behavior, setOpen } = createBehavior([createOption('a', 'One')]);
			setOpen(true);
			behavior.setActiveOption(0);

			const onSelectActive = vi.fn();
			const onClose = vi.fn();
			behavior.handleKeydown(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }), {
				isOpen: true,
				canUseSpace: true,
				tabSelectsActive,
				enterWhenClosed: 'open',
				enterWithoutActive: 'ignore',
				onOpen: vi.fn(),
				onClose,
				onSelectActive,
			});

			expect(onSelectActive).toHaveBeenCalledTimes(picks);
			expect(onClose).toHaveBeenCalledWith('tab');
		},
	);

	it('reports focus and pointer interactions outside the popover tree while open', () => {
		const onDismiss = vi.fn();
		const anchor = document.createElement('button');
		const floating = document.createElement('div');
		const inside = document.createElement('button');
		const outside = document.createElement('button');
		floating.append(inside);
		document.body.append(anchor, floating, outside);
		const controller = new ListboxPopoverController({
			getAnchor: () => anchor,
			getFloating: () => floating,
			getOpen: () => true,
			getOptions: () => [],
			getActiveDescendantHost: () => anchor,
			getOptionIdPrefix: () => 'rui-test-option',
			onDismiss,
		});
		controller.attach();

		inside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		anchor.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }));
		expect(onDismiss).not.toHaveBeenCalled();

		outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		anchor.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		outside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(onDismiss).toHaveBeenCalledTimes(2);

		controller.destroy();
		anchor.remove();
		floating.remove();
		outside.remove();
	});
});

describe('ListboxPopoverController lifecycle on a plain element', () => {
	const observers: { disconnected: boolean }[] = [];

	class RecordingResizeObserver {
		record = { disconnected: false };
		constructor() {
			observers.push(this.record);
		}
		observe(): void {}
		unobserve(): void {}
		disconnect(): void {
			this.record.disconnected = true;
		}
	}

	afterEach(() => {
		vi.unstubAllGlobals();
		observers.length = 0;
	});

	function mountOpen() {
		vi.stubGlobal('ResizeObserver', RecordingResizeObserver);
		const anchor = document.createElement('button');
		const floating = document.createElement('div');
		document.body.append(anchor, floating);
		const config = {
			getAnchor: () => anchor,
			getFloating: () => floating,
			getOpen: () => true,
			getOptions: () => [] as HTMLElement[],
			getActiveDescendantHost: () => anchor,
			getOptionIdPrefix: () => 'rui-test-option',
		};
		return { anchor, floating, config };
	}

	it('stays inert until attach, then positions, and releases everything on destroy', () => {
		const { anchor, floating, config } = mountOpen();
		const controller = new ListboxPopoverController(config);

		controller.syncPopoverPosition();
		expect(observers).toHaveLength(0);

		controller.attach();
		controller.attach();
		controller.syncPopoverPosition();
		expect(observers).toHaveLength(1);
		expect(observers[0].disconnected).toBe(false);

		controller.destroy();
		controller.destroy();
		expect(observers[0].disconnected).toBe(true);

		controller.syncPopoverPosition();
		expect(observers).toHaveLength(1);

		anchor.remove();
		floating.remove();
	});

	it('positions again after destroy and attach', () => {
		const { anchor, floating, config } = mountOpen();
		const controller = new ListboxPopoverController(config);

		controller.attach();
		controller.destroy();
		controller.attach();
		controller.syncPopoverPosition();

		expect(observers).toHaveLength(1);
		expect(observers[0].disconnected).toBe(false);

		controller.destroy();
		anchor.remove();
		floating.remove();
	});

	it('createListboxPopoverController attaches on connect and destroys on cleanup', () => {
		const { anchor, floating, config } = mountOpen();
		const connected: (() => void)[] = [];
		const cleanup: (() => void)[] = [];
		const controller = createListboxPopoverController(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			config,
		);

		controller.syncPopoverPosition();
		expect(observers).toHaveLength(0);

		connected.forEach((callback) => callback());
		controller.syncPopoverPosition();
		expect(observers[0].disconnected).toBe(false);

		cleanup.forEach((callback) => callback());
		expect(observers[0].disconnected).toBe(true);

		anchor.remove();
		floating.remove();
	});
});

describe('ListboxPopoverController portal', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	function setup(config: { portal?: boolean; getPortalContainer?: () => ParentNode | null } = {}) {
		const host = document.createElement('div');
		const anchor = document.createElement('div');
		const floating = document.createElement('div');
		const input = document.createElement('input');
		host.append(anchor, floating);
		document.body.append(host);
		let open = true;
		const behavior = new ListboxPopoverController({
			getAnchor: () => anchor,
			getFloating: () => floating,
			getOpen: () => open,
			getOptions: () => [],
			getActiveDescendantHost: () => input,
			getOptionIdPrefix: () => 'rui-test-option',
			...config,
		});
		behavior.attach();
		return { host, floating, behavior, setOpen: (next: boolean) => (open = next) };
	}

	it('keeps the popup in place by default', () => {
		const { host, floating, behavior } = setup();

		behavior.syncPopoverPosition();

		expect(floating.parentNode).toBe(host);
		behavior.destroy();
	});

	it('mounts the popup in the container while it is open and returns it on close', () => {
		const frame = document.createElement('div');
		document.body.append(frame);
		const { host, floating, behavior, setOpen } = setup({ portal: true, getPortalContainer: () => frame });

		behavior.syncPopoverPosition();
		expect(floating.parentNode).toBe(frame);

		setOpen(false);
		behavior.syncPopoverPosition();
		expect(floating.parentNode).toBe(host);
		behavior.destroy();
	});

	it('follows updateConfig for the next sync', () => {
		const { host, floating, behavior } = setup();

		behavior.updateConfig({ portal: true });
		behavior.syncPopoverPosition();
		expect(floating.parentNode).toBe(document.body);

		behavior.updateConfig({ portal: false });
		behavior.syncPopoverPosition();
		expect(floating.parentNode).toBe(host);
		behavior.destroy();
	});

	it('returns the popup while it is portaled out of a host that cannot find it, and during its exit', () => {
		const host = document.createElement('div');
		const anchor = document.createElement('div');
		const popup = withSlowExit(document.createElement('div'));
		host.append(anchor, popup);
		document.body.append(host);
		let open = true;
		const behavior = new ListboxPopoverController({
			getAnchor: () => anchor,
			getFloating: () => host.querySelector<HTMLElement>('[data-slow-exit]'),
			getOpen: () => open,
			getOptions: () => [],
			getActiveDescendantHost: () => null,
			getOptionIdPrefix: () => 'rui-test-option',
			portal: true,
		});
		behavior.attach();

		behavior.syncPopoverPosition();
		expect(host.contains(popup)).toBe(false);
		expect(behavior.getFloatingElement()).toBe(popup);

		open = false;
		behavior.syncPopoverPosition();
		expect(popup.parentNode).toBe(document.body);
		expect(behavior.getFloatingElement()).toBe(popup);
		behavior.destroy();
	});
});
