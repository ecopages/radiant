import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { RuiPopover } from './popover';
import { RuiPopover as RuiPopoverElement } from './popover.script';
import { expectPopupFoundAcrossPortalCycle } from '../../../controllers/exit-transition.fixture';
void RuiPopoverElement;

describe('rui-popover dismissal', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function mountOpen() {
		const container = document.createElement('div');
		const outside = document.createElement('button');
		document.body.append(container, outside);
		createRoot(container).render(
			<RuiPopover trigger={<button type="button">Open</button>}>
				<button type="button" data-inside>
					Inside
				</button>
			</RuiPopover>,
		);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		host.setOpen(true);
		const surface = document.querySelector('[data-ref="surface"]') as HTMLElement;
		await host.updateComplete;
		expect(surface.parentElement).toBe(document.body);
		return { host, surface, outside, inside: surface.querySelector('[data-inside]') as HTMLElement };
	}

	it('closes when focus leaves a portaled surface, which sits outside the host element', async () => {
		const { host, inside, outside } = await mountOpen();

		inside.focus();
		expect(host.open).toBe(true);
		outside.focus();

		await host.updateComplete;
		expect(host.open).toBe(false);
	});

	it('stays open while focus moves within the portaled surface and its trigger', async () => {
		const { host, inside } = await mountOpen();
		const trigger = host.querySelector('[data-popover-trigger] button') as HTMLElement;

		inside.focus();
		trigger.focus();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(host.open).toBe(true);
	});
});

describe('rui-popover dialog name', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('names the dialog after its trigger', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiPopover trigger={<button type="button">Filters</button>}>
				<p>Body</p>
			</RuiPopover>,
		);
		const popover = container.querySelector('rui-popover') as HTMLElementTagNameMap['rui-popover'];
		await popover.updateComplete;

		const trigger = container.querySelector('button')!;
		expect(trigger.id).not.toBe('');
		expect(document.querySelector('[role="dialog"]')!.getAttribute('aria-labelledby')).toBe(trigger.id);
	});

	it.each([false, true])(
		'gives way to an aria-label set on the dialog after it connected, open: %s',
		async (open) => {
			const container = document.createElement('div');
			document.body.append(container);
			createRoot(container).render(
				<RuiPopover trigger={<button type="button">Filters</button>}>
					<p>Body</p>
				</RuiPopover>,
			);
			const popover = container.querySelector('rui-popover') as HTMLElementTagNameMap['rui-popover'];
			await popover.updateComplete;
			const surface = document.querySelector<HTMLElement>('[role="dialog"]')!;
			popover.setOpen(open);
			await popover.updateComplete;

			surface.setAttribute('aria-label', 'Own name');
			await new Promise((resolve) => setTimeout(resolve, 0));
			expect(surface.hasAttribute('aria-labelledby')).toBe(false);

			popover.setOpen(!open);
			await popover.updateComplete;
			expect(surface.hasAttribute('aria-labelledby')).toBe(false);

			surface.removeAttribute('aria-label');
			await new Promise((resolve) => setTimeout(resolve, 0));
			expect(surface.getAttribute('aria-labelledby')).toBe(container.querySelector('button')!.id);
		},
	);

	it('takes its name back when the external anchor stops matching', async () => {
		document.body.innerHTML = `
			<button type="button" id="elsewhere">Filters</button>
			<rui-popover portal="false" anchor="#elsewhere">
				<div data-ref="host">
					<div data-ref="surface" role="dialog"></div>
				</div>
			</rui-popover>`;
		const popover = document.querySelector('rui-popover') as HTMLElementTagNameMap['rui-popover'];
		await popover.updateComplete;
		const surface = document.querySelector('[data-ref="surface"]')!;
		expect(surface.getAttribute('aria-labelledby')).toBe('elsewhere');

		document.querySelector('button')!.id = 'renamed';
		surface.setAttribute('aria-label', 'Own name');
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(surface.hasAttribute('aria-labelledby')).toBe(false);
	});

	it('takes back a name that came with server markup, once the dialog gets an aria-label', async () => {
		document.body.innerHTML = `
			<rui-popover portal="false">
				<div data-ref="host">
					<span data-popover-trigger><button type="button" id="served">Filters</button></span>
					<div data-ref="surface" role="dialog" aria-labelledby="served" data-rui-popover-labelled-by="served"></div>
				</div>
			</rui-popover>`;
		const popover = document.querySelector('rui-popover') as HTMLElementTagNameMap['rui-popover'];
		await popover.updateComplete;
		const surface = document.querySelector('[data-ref="surface"]')!;

		surface.setAttribute('aria-label', 'Own name');
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(surface.hasAttribute('aria-labelledby')).toBe(false);
	});

	it.each(['aria-label', 'aria-labelledby'])('leaves a dialog that has its own %s', async (attribute) => {
		document.body.innerHTML = `
			<rui-popover portal="false">
				<div data-ref="host">
					<span data-popover-trigger><button type="button">Filters</button></span>
					<div data-ref="surface" role="dialog" ${attribute}="own-name"></div>
				</div>
			</rui-popover>`;
		const popover = document.querySelector('rui-popover') as HTMLElementTagNameMap['rui-popover'];
		await popover.updateComplete;

		const surface = document.querySelector('[data-ref="surface"]')!;
		expect(document.querySelector('button')!.getAttribute('aria-controls')).toBe(surface.id);
		expect(surface.getAttribute(attribute)).toBe('own-name');
		expect(surface.getAttributeNames().filter((name) => name.startsWith('aria-label'))).toEqual([attribute]);
	});
});

describe('rui-popover external anchor', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(['replaced', 'removed and added back later'])('toggles from an anchor that is %s', async (change) => {
		const container = document.createElement('div');
		document.body.append(container);
		const anchor = document.createElement('button');
		anchor.id = 'external-anchor';
		document.body.append(anchor);
		createRoot(container).render(<RuiPopover anchor="#external-anchor">Body</RuiPopover>);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		await new Promise((resolve) => setTimeout(resolve, 0));

		const fresh = anchor.cloneNode(true) as HTMLElement;
		if (change === 'replaced') {
			anchor.replaceWith(fresh);
		} else {
			anchor.remove();
			await new Promise((resolve) => setTimeout(resolve, 0));
			document.body.append(fresh);
		}
		fresh.click();

		expect(host.open).toBe(true);
	});
});

describe('rui-popover external anchor handlers', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('toggles from an anchor whose own click handler stops propagation', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		const anchor = document.createElement('button');
		anchor.id = 'external-anchor';
		anchor.addEventListener('click', (event) => event.stopPropagation());
		document.body.append(anchor);
		createRoot(container).render(<RuiPopover anchor="#external-anchor">Body</RuiPopover>);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		await new Promise((resolve) => setTimeout(resolve, 0));

		anchor.click();

		expect(host.open).toBe(true);
	});
});

describe('rui-popover portal container', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function mountPopover(attributes: { portalContainer?: string } = {}) {
		const container = document.createElement('div');
		const frame = document.createElement('div');
		frame.id = 'frame';
		document.body.append(container, frame);
		createRoot(container).render(
			<RuiPopover trigger={<button type="button">Open</button>} {...attributes}>
				Body
			</RuiPopover>,
		);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		const surface = host.querySelector('[data-ref="surface"]') as HTMLElement;
		return { host, surface, frame };
	}

	it('mounts the surface in the element a selector names, and back in the host on close', async () => {
		const { host, surface, frame } = await mountPopover({ portalContainer: '#frame' });

		host.setOpen(true);
		await host.updateComplete;
		expect(surface.parentElement).toBe(frame);

		host.setOpen(false);
		await host.updateComplete;
		expect(host.contains(surface)).toBe(true);
	});

	it('honors a container property changed between opens', async () => {
		const { host, surface, frame } = await mountPopover();
		const other = document.createElement('div');
		document.body.append(other);

		host.portalContainer = frame;
		host.setOpen(true);
		await host.updateComplete;
		expect(surface.parentElement).toBe(frame);
		host.setOpen(false);
		await host.updateComplete;
		expect(host.contains(surface)).toBe(true);

		host.portalContainer = () => other;
		host.setOpen(true);
		await host.updateComplete;
		expect(surface.parentElement).toBe(other);
	});
});

describe('rui-popover trigger wiring', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function mountPopover(declaresMenu = false) {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiPopover
				trigger={
					<button type="button" aria-haspopup={declaresMenu ? 'menu' : undefined}>
						Open
					</button>
				}
			>
				<span>Body</span>
			</RuiPopover>,
		);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		host.setOpen(true);
		return { host, trigger: host.querySelector('[data-popover-trigger] button') as HTMLElement };
	}

	it('declares aria-haspopup="dialog" with aria-controls and aria-expanded on the trigger', async () => {
		const { host, trigger } = await mountPopover();
		const surface = document.querySelector('[data-ref="surface"]') as HTMLElement;

		expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
		expect(trigger.getAttribute('aria-controls')).toBe(surface.id);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		host.setOpen(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});

	it('keeps an aria-haspopup the trigger already declares', async () => {
		const { host, trigger } = await mountPopover(true);
		expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
		host.remove();
		expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
	});

	it('takes the aria attributes it added off the trigger when the popover disconnects', async () => {
		const { host, trigger } = await mountPopover();
		expect(trigger.hasAttribute('aria-controls')).toBe(true);

		host.remove();

		expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
		expect(trigger.hasAttribute('aria-controls')).toBe(false);
		expect(trigger.hasAttribute('aria-expanded')).toBe(false);
	});

	it('moves the aria attributes to a new anchor when the anchor selector changes', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<>
				<button type="button" id="first">
					First
				</button>
				<button type="button" id="second">
					Second
				</button>
				<RuiPopover anchor="#first">
					<span>Body</span>
				</RuiPopover>
			</>,
		);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		const first = container.querySelector('#first') as HTMLElement;
		const second = container.querySelector('#second') as HTMLElement;
		await host.updateComplete;
		expect(first.getAttribute('aria-controls')).toBeTruthy();

		host.anchor = '#second';

		await host.updateComplete;
		expect(second.getAttribute('aria-controls')).toBeTruthy();
		expect(first.hasAttribute('aria-controls')).toBe(false);
		expect(first.hasAttribute('aria-haspopup')).toBe(false);
	});
});

describe('rui-popover reads its portaled surface from the popover controller', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('finds the current surface while open, during its exit, and after a reopen with a new node', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiPopover trigger={<button type="button">Open</button>}>
				<span>Inside</span>
			</RuiPopover>,
		);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		const surface = host.querySelector('[data-ref="surface"]') as HTMLElement;
		const controller = Reflect.get(host, 'controller') as { getFloatingElement(): HTMLElement | null };

		await expectPopupFoundAcrossPortalCycle({
			popup: surface,
			portaled: true,
			find: () => controller.getFloatingElement(),
			open: async () => {
				host.setOpen(true);
				await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
			},
			close: async () => {
				host.setOpen(false);
				await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
			},
		});
	});
});

describe('rui-popover direction', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('lays a portaled surface out right to left when its trigger sits in a right-to-left section', async () => {
		const container = document.createElement('div');
		container.dir = 'rtl';
		document.body.append(container);
		createRoot(container).render(
			<RuiPopover trigger={<button type="button">Open</button>}>
				<p>Inside</p>
			</RuiPopover>,
		);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;

		host.setOpen(true);
		await host.updateComplete;

		const surface = document.querySelector('[data-ref="surface"]') as HTMLElement;
		expect(surface.parentElement).toBe(document.body);
		expect(getComputedStyle(surface).direction).toBe('rtl');
		expect(surface.matches(':dir(rtl)')).toBe(true);
	});

	it('takes the direction of an external anchor in a right-to-left section', async () => {
		const container = document.createElement('div');
		const section = document.createElement('section');
		section.dir = 'rtl';
		section.innerHTML = '<button type="button" id="rtl-anchor">Open</button>';
		document.body.append(container, section);
		createRoot(container).render(<RuiPopover anchor="#rtl-anchor">Body</RuiPopover>);
		const host = container.querySelector('rui-popover') as RuiPopoverElement;
		await host.updateComplete;
		await new Promise((resolve) => setTimeout(resolve, 0));

		host.setOpen(true);
		await host.updateComplete;

		const surface = document.querySelector('[data-ref="surface"]') as HTMLElement;
		expect(surface.parentElement).toBe(document.body);
		expect(getComputedStyle(surface).direction).toBe('rtl');
	});
});
