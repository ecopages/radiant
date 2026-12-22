import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable, type JsxRoot } from '@ecopages/jsx';
import { RuiDialog, getOpenDialogId, installDialogs, openDialog } from '../dialog';
import { RuiMenuButton } from '../menu-button';
import { RuiToaster, toast } from '../toast';
import { RuiTooltip } from '../tooltip/tooltip';
import { RuiDrawer, RuiDrawerBody, RuiDrawerClose, RuiDrawerHandle, RuiDrawerTitle, type RuiDrawerSide } from './index';

let root: JsxRoot | null = null;

async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

async function mount(element: JsxRenderable): Promise<void> {
	root = createRoot(document.body.appendChild(document.createElement('div')));
	root.render(element);
	await settled();
}

const find = <T extends HTMLElement>(selector: string) => document.querySelector(selector) as T;
const drawer = (id = 'drawer') => find<HTMLElement & { open: boolean }>(`#${id}`);

async function open(id = 'drawer'): Promise<void> {
	drawer(id).open = true;
	await settled();
}

function view(props: { side?: RuiDrawerSide; children?: JsxRenderable } = {}): JsxRenderable {
	return (
		<>
			<button id="trigger">Open</button>
			<RuiDrawer id="drawer" side={props.side}>
				<RuiDrawerHandle />
				<RuiDrawerClose />
				<RuiDrawerTitle>Filters</RuiDrawerTitle>
				<RuiDrawerBody>
					<button id="last">Apply</button>
					{props.children}
				</RuiDrawerBody>
			</RuiDrawer>
		</>
	);
}

/** Drags the handle by `dx`, `dy` in even steps over `ms`. Event times are set, so speed does not depend on the machine. */
function drag(dx: number, dy: number, ms: number, end = 'pointerup', selector = '[data-ref="drag-handle"]'): void {
	const handle = find(selector);
	const steps = 10;
	const fire = (type: string, step: number, target: EventTarget) => {
		const event = new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			button: 0,
			isPrimary: true,
			pointerId: 7,
			clientX: 200 + (dx * step) / steps,
			clientY: 200 + (dy * step) / steps,
		});
		Object.defineProperty(event, 'timeStamp', { value: 1000 + (ms * step) / steps });
		target.dispatchEvent(event);
	};
	fire('pointerdown', 0, handle);
	for (let step = 1; step <= steps; step += 1) {
		fire('pointermove', step, document);
	}
	if (end) {
		fire(end, steps, document);
	}
}

/** Lets go of a `drag` that was left unfinished, `dx` from where it started and `ms` into it. */
function release(dx: number, ms = 1000): void {
	const event = (type: string) => {
		const pointer = new PointerEvent(type, {
			bubbles: true,
			isPrimary: true,
			pointerId: 7,
			clientX: 200 + dx,
			clientY: 200,
		});
		Object.defineProperty(pointer, 'timeStamp', { value: 1000 + ms });
		document.dispatchEvent(pointer);
	};
	event('pointermove');
	event('pointerup');
}

afterEach(() => {
	root?.unmount();
	root = null;
	document.body.innerHTML = '';
	document.documentElement.removeAttribute('dir');
	vi.restoreAllMocks();
});

describe('RuiDrawer as a modal', () => {
	it('takes focus, keeps Tab inside, holds the page and returns focus on Escape', async () => {
		await mount(view());
		find('#trigger').focus();
		await open();

		const close = find('[data-dialog-close]');
		expect(document.activeElement).toBe(close);
		expect(find('#trigger').inert).toBe(true);
		expect(document.documentElement.style.overflow).toBe('hidden');
		await userEvent.tab({ shift: true });
		expect(document.activeElement).toBe(find('#last'));
		await userEvent.tab();
		expect(document.activeElement).toBe(close);

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(drawer().open).toBe(false);
		expect(document.activeElement).toBe(find('#trigger'));
		expect(document.querySelector('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('is named by its title', async () => {
		await mount(view());
		const panel = find('[role="dialog"]');
		expect(document.getElementById(panel.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Filters');
	});

	it.each([
		['backdrop', '#drawer [data-ref="backdrop"]'],
		['dismiss', '#drawer [data-dialog-close]'],
	])('closes once with reason %s', async (reason, target) => {
		await mount(view());
		const onClose = vi.fn();
		drawer().addEventListener('rui-close', (event) => onClose((event as CustomEvent).detail));
		await open();

		find(target).click();
		expect(onClose.mock.calls).toEqual([[{ reason }]]);
		expect(drawer().open).toBe(false);
	});

	it('gives Escape to a tooltip inside it first', async () => {
		await mount(
			view({
				children: (
					<RuiTooltip content="Tip" delay={0}>
						<button id="tipped">T</button>
					</RuiTooltip>
				),
			}),
		);
		await open();
		find('#tipped').focus();
		await expect.poll(() => find('[role="tooltip"]').hidden).toBe(false);

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(find('[role="tooltip"]').hidden).toBe(true);
		expect(drawer().open).toBe(true);
	});

	it('keeps the page held until the last of two drawers closes', async () => {
		await mount(
			<>
				<button id="page">Page</button>
				<RuiDrawer id="one" label="One">
					<button id="in-one">1</button>
				</RuiDrawer>
				<RuiDrawer id="two" label="Two">
					<button id="in-two">2</button>
				</RuiDrawer>
			</>,
		);
		find('#page').focus();
		await open('one');
		await open('two');
		drawer('one').open = false;
		await settled();

		expect(document.activeElement).toBe(find('#in-two'));
		expect(find('#page').inert).toBe(true);
		expect(document.documentElement.style.overflow).toBe('hidden');
		drawer('two').open = false;
		await settled();
		expect(document.activeElement).toBe(find('#page'));
		expect(find('#page').inert).toBe(false);
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('closes only the dialog nested in it', async () => {
		await mount(
			view({
				children: (
					<RuiDialog id="inner" label="Inner">
						<button data-dialog-close id="inner-close">
							Done
						</button>
					</RuiDialog>
				),
			}),
		);
		await open();
		await open('inner');
		find('#inner-close').click();
		await settled();

		expect(drawer('inner').open).toBe(false);
		expect(drawer().open).toBe(true);
	});

	it('gives the page back when it closes with a dialog open inside', async () => {
		await mount(
			view({
				children: (
					<RuiDialog id="inner" label="Inner">
						<button>Done</button>
					</RuiDialog>
				),
			}),
		);
		find('#trigger').focus();
		await open();
		await open('inner');
		drawer().open = false;
		await settled();

		expect(document.querySelector('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
		expect(document.activeElement).toBe(find('#trigger'));
	});

	it('gives Escape to a menu inside it first', async () => {
		await mount(view({ children: <RuiMenuButton trigger="Sort" items={[{ value: 'name', label: 'Name' }]} /> }));
		await open();
		const button = find('rui-menu-button [aria-haspopup]');
		button.click();
		await expect.poll(() => button.getAttribute('aria-expanded')).toBe('true');

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(button.getAttribute('aria-expanded')).toBe('false');
		expect(drawer().open).toBe(true);
	});

	it('leaves toasts usable', async () => {
		await mount(
			<>
				<RuiToaster />
				{view()}
			</>,
		);
		await open();
		toast('Saved', { duration: 60_000 });
		await expect.poll(() => document.querySelector('rui-toast')).not.toBeNull();
		expect(find('rui-toast').closest('[inert]')).toBeNull();
		toast.clear();
	});

	it('leaves a registered dialog open when the drawer over it closes', async () => {
		const uninstall = installDialogs();
		await mount(
			<>
				<RuiDialog id="named" label="Named">
					<RuiDrawer id="nested" label="Nested">
						<RuiDrawerClose />
					</RuiDrawer>
				</RuiDialog>
				{view()}
			</>,
		);
		openDialog('named');
		await settled();
		await open();
		find('#drawer [data-dialog-close]').click();
		await settled();
		expect(drawer('named').open).toBe(true);

		await open('nested');
		find('#nested [data-dialog-close]').click();
		await settled();
		expect(getOpenDialogId()).toBe('named');
		uninstall();
	});

	it('releases the page when removed while open', async () => {
		await mount(view());
		await open();
		drawer().remove();
		await settled();

		expect(find('#trigger').inert).toBe(false);
		expect(document.documentElement.style.overflow).toBe('');
	});
});

describe('RuiDrawer drag', () => {
	const sides: [RuiDrawerSide, 'ltr' | 'rtl', number, number][] = [
		['right', 'ltr', 1, 0],
		['left', 'ltr', -1, 0],
		['right', 'rtl', -1, 0],
		['left', 'rtl', 1, 0],
		['top', 'ltr', 0, -1],
		['bottom', 'ltr', 0, 1],
	];

	it.each(sides)('closes a %s drawer in %s when flicked toward its edge', async (side, dir, x, y) => {
		document.documentElement.dir = dir;
		await mount(view({ side }));
		const onClose = vi.fn();
		drawer().addEventListener('rui-close', (event) => onClose((event as CustomEvent).detail));
		await open();

		drag(-x * 60, -y * 60, 60);
		expect(drawer().open).toBe(true);
		drag(x * 60, y * 60, 60);
		expect(onClose.mock.calls).toEqual([[{ reason: 'drag' }]]);
	});

	it('closes a slow drag only past two fifths of its size', async () => {
		await mount(view());
		await open();
		const size = find('[role="dialog"]').offsetWidth;

		drag(size * 0.3, 0, 5000);
		expect(drawer().open).toBe(true);
		expect(find('[role="dialog"]').style.getPropertyValue('--rui-drawer-drag')).toBe('');
		drag(size * 0.5, 0, 5000);
		expect(drawer().open).toBe(false);
	});

	it('stays open when a drag past two fifths ends with a flick back', async () => {
		await mount(view());
		await open();
		const reach = find('[role="dialog"]').offsetWidth * 0.8;

		drag(reach, 0, 5000, '');
		release(reach - 60, 5040);
		expect(drawer().open).toBe(true);
	});

	it('moves the panel with the pointer, and never past its place', async () => {
		await mount(view());
		await open();
		const panel = find('[role="dialog"]');
		const shell = find('#drawer [data-ref="root"]');

		drag(80, 0, 400, '');
		expect(panel.style.getPropertyValue('--rui-drawer-drag')).toBe('80px');
		expect(shell.hasAttribute('data-dragging')).toBe(true);
		document.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, bubbles: true }));
		expect(shell.hasAttribute('data-dragging')).toBe(false);
		drag(-80, 0, 400, '');
		expect(panel.style.getPropertyValue('--rui-drawer-drag')).toBe('0px');
		document.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, bubbles: true }));
	});

	it.each([
		['cancelled', 'pointercancel', undefined],
		['started outside the handle', 'pointerup', '#last'],
	])('stays open after a flick that was %s', async (_how, end, selector) => {
		await mount(view());
		await open();

		drag(300, 0, 60, end, selector);
		expect(drawer().open).toBe(true);
	});

	it('forgets a drag when the drawer closes during it', async () => {
		await mount(view());
		await open();
		drag(300, 0, 60, '');
		await userEvent.keyboard('{Escape}');
		await settled();
		expect(find('#drawer [data-ref="root"]').hasAttribute('data-dragging')).toBe(false);
		await open();
		release(300);

		expect(drawer().open).toBe(true);
	});

	it('forgets a drag when a close listener reopens the drawer at once', async () => {
		await mount(view());
		await open();
		drawer().addEventListener('rui-close', () => (drawer().open = true), { once: true });
		drag(300, 0, 60, '');
		await userEvent.keyboard('{Escape}');
		await settled();
		release(300);

		expect(drawer().open).toBe(true);
	});

	it('ignores a drag under reduced motion', async () => {
		await mount(view());
		await open();
		const real = window.matchMedia.bind(window);
		vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
			query.includes('reduced-motion') ? ({ matches: true } as MediaQueryList) : real(query),
		);

		drag(300, 0, 60);
		expect(drawer().open).toBe(true);
	});
});
