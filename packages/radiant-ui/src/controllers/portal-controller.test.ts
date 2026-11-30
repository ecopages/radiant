import { afterEach, describe, expect, it } from 'vitest';
import type { ControllerHost } from './controller';
import { PortalController, createPortalController, portalOrigin } from './portal-controller';

describe('PortalController', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	function setup(origin: HTMLElement = document.createElement('div')) {
		const before = document.createElement('span');
		const node = document.createElement('div');
		const after = document.createElement('span');
		origin.append(before, node, after);
		document.body.append(origin);
		return { origin, before, node, after };
	}

	it('moves the node to the container on attach and back to its place on destroy', () => {
		const { origin, before, node, after } = setup();
		const portal = new PortalController({ getNode: () => node });

		portal.attach();
		expect(node.parentNode).toBe(document.body);
		expect([...origin.children]).toEqual([before, after]);

		portal.destroy();
		expect([...origin.children]).toEqual([before, node, after]);
		expect(origin.childNodes).toHaveLength(3);
	});

	it('exposes the mounted node from attach until destroy', () => {
		const { node } = setup();
		const portal = new PortalController({ getNode: () => node });
		expect(portal.mountedNode).toBeNull();

		portal.attach();
		expect(portal.mountedNode).toBe(node);

		portal.destroy();
		expect(portal.mountedNode).toBeNull();
	});

	it('records where the node came from for itself and its descendants, until destroy', () => {
		const { origin, before, node } = setup();
		const child = document.createElement('i');
		node.append(child);
		const portal = new PortalController({ getNode: () => node });
		expect(portalOrigin(node)).toBeNull();

		portal.attach();
		expect(portalOrigin(node)?.parentNode).toBe(origin);
		expect(portalOrigin(child)).toBe(portalOrigin(node));
		expect(portalOrigin(before)).toBeNull();

		portal.destroy();
		expect(portalOrigin(node)).toBeNull();
	});

	it('mounts into the container the getter returns', () => {
		const { node } = setup();
		const container = document.createElement('section');
		document.body.append(container);

		new PortalController({ getNode: () => node, getContainer: () => container }).attach();

		expect(node.parentNode).toBe(container);
	});

	it('is idempotent, and can attach again after destroy', () => {
		const { origin, node } = setup();
		const portal = new PortalController({ getNode: () => node });

		portal.attach();
		portal.attach();
		portal.destroy();
		portal.destroy();
		expect(node.parentNode).toBe(origin);
		expect(origin.childNodes).toHaveLength(3);

		portal.attach();
		expect(node.parentNode).toBe(document.body);
		portal.destroy();
		expect(node.parentNode).toBe(origin);
	});

	it('moves to the node the getter returns when attached again, putting the old one back', () => {
		const first = setup();
		const second = setup();
		let current: HTMLElement | null = first.node;
		const portal = new PortalController({ getNode: () => current });

		portal.attach();
		current = second.node;
		portal.attach();

		expect([...first.origin.children]).toEqual([first.before, first.node, first.after]);
		expect(second.node.parentNode).toBe(document.body);
		expect([...second.origin.children]).toEqual([second.before, second.after]);

		current = null;
		portal.attach();

		expect(portal.isMounted).toBe(false);
		expect([...second.origin.children]).toEqual([second.before, second.node, second.after]);
	});

	it('mounts nothing while the getter has no node yet', () => {
		const portal = new PortalController({ getNode: () => null });

		portal.attach();
		portal.destroy();

		expect(document.body.childNodes).toHaveLength(0);
	});

	it('mounts nothing for a node that has no parent', () => {
		const node = document.createElement('div');
		const portal = new PortalController({ getNode: () => node });

		portal.attach();

		expect(node.parentNode).toBeNull();
		expect(portal.isMounted).toBe(false);
	});

	it('is bound to a host through createPortalController', () => {
		const { origin, node } = setup();
		const connected: Array<() => void> = [];
		const cleanup: Array<() => void> = [];
		const host: ControllerHost = {
			registerConnectedCallback: (callback) => connected.push(callback),
			registerCleanupCallback: (callback) => cleanup.push(callback),
		};

		createPortalController(host, { getNode: () => node });
		expect(node.parentNode).toBe(origin);

		connected.forEach((callback) => callback());
		expect(node.parentNode).toBe(document.body);

		cleanup.forEach((callback) => callback());
		expect(node.parentNode).toBe(origin);
	});

	describe('theme carried to the portaled node', () => {
		it('keeps the --rui-* values, dark scope and data-theme of the origin, and removes them on destroy', () => {
			const themed = document.createElement('section');
			themed.classList.add('dark');
			themed.setAttribute('data-theme', 'ocean');
			themed.style.setProperty('--rui-popover-surface', 'rgb(1, 2, 3)');
			const { node } = setup(themed);
			node.classList.add('rui-popover');
			const portal = new PortalController({ getNode: () => node });

			expect(getComputedStyle(node).getPropertyValue('--rui-popover-surface')).toBe('rgb(1, 2, 3)');

			portal.attach();
			expect(node.parentNode).toBe(document.body);
			expect(getComputedStyle(node).getPropertyValue('--rui-popover-surface')).toBe('rgb(1, 2, 3)');
			expect(node.classList.contains('dark')).toBe(true);
			expect(node.getAttribute('data-theme')).toBe('ocean');

			portal.destroy();
			expect(node.classList.contains('dark')).toBe(false);
			expect(node.hasAttribute('data-theme')).toBe(false);
			expect(node.style.getPropertyValue('--rui-popover-surface')).toBe('');
			expect(node.className).toBe('rui-popover');
		});

		it('skips the move back when the origin removed its place, and still takes the theme off', () => {
			const themed = document.createElement('section');
			themed.classList.add('dark');
			themed.setAttribute('data-theme', 'ocean');
			themed.style.setProperty('--rui-a', 'origin');
			const { origin, node } = setup(themed);
			const portal = new PortalController({ getNode: () => node });

			portal.attach();
			origin.replaceChildren();

			expect(() => portal.destroy()).not.toThrow();
			expect(node.parentNode).toBe(document.body);
			expect(node.classList.contains('dark')).toBe(false);
			expect(node.hasAttribute('data-theme')).toBe(false);
			expect(node.style.getPropertyValue('--rui-a')).toBe('');
		});

		it('takes each --rui-* value from the nearest ancestor that sets it', () => {
			const outer = document.createElement('div');
			outer.style.setProperty('--rui-a', 'outer');
			outer.style.setProperty('--rui-b', 'outer');
			const inner = document.createElement('div');
			inner.style.setProperty('--rui-a', 'inner');
			const node = document.createElement('div');
			inner.append(node);
			outer.append(inner);
			document.body.append(outer);

			new PortalController({ getNode: () => node }).attach();

			expect(node.style.getPropertyValue('--rui-a')).toBe('inner');
			expect(node.style.getPropertyValue('--rui-b')).toBe('outer');
		});

		it('leaves a --rui-* value the node already sets, and the theme it already has', () => {
			const origin = document.createElement('div');
			origin.classList.add('dark');
			origin.style.setProperty('--rui-a', 'origin');
			const { node } = setup(origin);
			node.classList.add('dark');
			node.style.setProperty('--rui-a', 'own');
			const portal = new PortalController({ getNode: () => node });

			portal.attach();
			portal.destroy();

			expect(node.style.getPropertyValue('--rui-a')).toBe('own');
			expect(node.classList.contains('dark')).toBe(true);
		});

		it('does not carry properties outside the --rui-* namespace', () => {
			const origin = document.createElement('div');
			origin.style.setProperty('--other', 'x');
			origin.style.color = 'red';
			const { node } = setup(origin);

			new PortalController({ getNode: () => node }).attach();

			expect(node.style.getPropertyValue('--other')).toBe('');
			expect(node.style.color).toBe('');
		});

		it('keeps the direction the node resolved under a dir ancestor, and removes it on destroy', () => {
			const section = document.createElement('section');
			section.dir = 'rtl';
			const { node } = setup(section);
			const portal = new PortalController({ getNode: () => node });

			portal.attach();
			expect(node.parentNode).toBe(document.body);
			expect(node.getAttribute('dir')).toBe('rtl');
			expect(getComputedStyle(node).direction).toBe('rtl');
			expect(node.matches(':dir(rtl)')).toBe(true);

			portal.destroy();
			expect(node.hasAttribute('dir')).toBe(false);
		});

		it('takes the direction of the element getDirectionSource returns', () => {
			const anchor = document.createElement('button');
			anchor.dir = 'rtl';
			document.body.append(anchor);
			const { node } = setup();

			new PortalController({ getNode: () => node, getDirectionSource: () => anchor }).attach();

			expect(node.getAttribute('dir')).toBe('rtl');
		});

		it('leaves a dir the node already has, and sets none when no ancestor has one', () => {
			const rtl = document.createElement('div');
			rtl.dir = 'rtl';
			const { node: own } = setup(rtl);
			own.dir = 'ltr';
			const { node: plain } = setup();
			const portals = [own, plain].map((node) => new PortalController({ getNode: () => node }));

			portals.forEach((portal) => portal.attach());
			expect(own.getAttribute('dir')).toBe('ltr');
			expect(plain.hasAttribute('dir')).toBe(false);

			portals.forEach((portal) => portal.destroy());
			expect(own.getAttribute('dir')).toBe('ltr');
		});
	});

	describe('color scheme carried to the portaled node', () => {
		let sheet: HTMLStyleElement | null = null;

		function addRule(rule: string) {
			sheet = document.head.appendChild(document.createElement('style'));
			sheet.textContent = rule;
		}

		afterEach(() => {
			sheet?.remove();
			sheet = null;
			document.documentElement.removeAttribute('style');
		});

		it('does not carry dark from beyond a nearer light section', () => {
			const outer = document.createElement('div');
			outer.classList.add('dark');
			const section = document.createElement('section');
			section.classList.add('light');
			outer.append(section);
			const { node } = setup(outer);
			section.append(node);
			const portal = new PortalController({ getNode: () => node });

			portal.attach();
			expect(node.parentNode).toBe(document.body);
			expect(node.classList.contains('dark')).toBe(false);
			portal.destroy();
		});

		it('keeps the color-scheme the node resolved in its old place, and removes it on destroy', () => {
			const region = document.createElement('section');
			region.style.colorScheme = 'dark';
			const { node } = setup(region);
			const portal = new PortalController({ getNode: () => node });

			portal.attach();
			expect(node.parentNode).toBe(document.body);
			expect(node.style.colorScheme).toBe('dark');
			expect(getComputedStyle(node).colorScheme).toBe('dark');

			portal.destroy();
			expect(node.parentNode).toBe(region);
			expect(node.style.colorScheme).toBe('');
		});

		it('carries a color-scheme that a stylesheet rule sets on an ancestor', () => {
			addRule(`[data-scheme='light'] { color-scheme: light; }`);
			document.documentElement.style.colorScheme = 'dark';
			const region = document.createElement('section');
			region.dataset.scheme = 'light';
			const { node } = setup(region);

			new PortalController({ getNode: () => node }).attach();

			expect(node.parentNode).toBe(document.body);
			expect(getComputedStyle(node).colorScheme).toBe('light');
		});

		it('sets none when the container resolves the same one, and keeps the one the node sets inline', () => {
			const { node: same } = setup();
			const region = document.createElement('section');
			region.style.colorScheme = 'dark';
			const { node: own } = setup(region);
			own.style.colorScheme = 'light';
			const portals = [same, own].map((node) => new PortalController({ getNode: () => node }));

			portals.forEach((portal) => portal.attach());
			expect(same.style.colorScheme).toBe('');
			expect(own.style.colorScheme).toBe('light');

			portals.forEach((portal) => portal.destroy());
			expect(own.style.colorScheme).toBe('light');
		});

		it('sets none when the carried dark class already gives the node the scheme', () => {
			addRule(`.dark { color-scheme: dark; }`);
			const region = document.createElement('section');
			region.classList.add('dark');
			const { node } = setup(region);

			new PortalController({ getNode: () => node }).attach();

			expect(node.classList.contains('dark')).toBe(true);
			expect(node.style.colorScheme).toBe('');
			expect(getComputedStyle(node).colorScheme).toBe('dark');
		});
	});
});
