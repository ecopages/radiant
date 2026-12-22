import { afterEach, describe, expect, it } from 'vitest';
import { cdp, page } from 'vitest/browser';
import type {} from '@vitest/browser-playwright';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import '../../../styles/radiant-ui.css';
import './sidebar.css';
import { animationsFinished } from '../../../controllers/exit-transition.fixture';
import { RuiSidebar, RuiSidebarInset, RuiSidebarProvider, RuiSidebarTrigger } from './sidebar';

type SidebarEl = HTMLElement & {
	setOpen: (next: boolean) => void;
	mobileBreakpoint: number;
};

const cleanups: Array<() => void> = [];

afterEach(async () => {
	cleanups.splice(0).forEach((cleanup) => cleanup());
	await cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: '' }] });
});

function frame(): Promise<void> {
	return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Pauses the transitions on `element` at `ms`, so a mid-transition value is read without racing the clock. */
function pauseTransitionsAt(element: Element, ms: number): void {
	for (const animation of element.getAnimations()) {
		animation.pause();
		animation.currentTime = ms;
	}
}

function mount(element: JsxRenderable): HTMLElement {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root = createRoot(host);
	root.render(element);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	return host;
}

interface Drawer {
	sidebar: SidebarEl;
	shell: HTMLElement;
	pane: HTMLElement;
	scrim: HTMLElement;
}

/** Mounts a mobile drawer and waits until transitions are armed (`data-motion`). */
async function mountDrawer(options: { open: boolean; side?: 'left' | 'right'; breakpoint?: number }): Promise<Drawer> {
	const host = mount(
		<RuiSidebarProvider
			sidebar={
				<RuiSidebar
					id="drawer"
					collapsible="full"
					side={options.side ?? 'left'}
					open={options.open}
					mobileBreakpoint={options.breakpoint ?? 100_000}
					label="Drawer"
				>
					<span>Nav</span>
				</RuiSidebar>
			}
		>
			<RuiSidebarInset id="main">
				<p>Content</p>
			</RuiSidebarInset>
		</RuiSidebarProvider>,
	);
	const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
	const shell = host.querySelector('[data-ref="root"]') as HTMLElement;
	await waitUntil(() => shell.hasAttribute('data-motion'));
	return {
		sidebar,
		shell,
		pane: host.querySelector('[data-ref="pane"]') as HTMLElement,
		scrim: host.querySelector('[data-ref="scrim"]') as HTMLElement,
	};
}

async function waitUntil(check: () => boolean): Promise<void> {
	for (let i = 0; i < 100; i += 1) {
		if (check()) return;
		await frame();
	}
	throw new Error('Timed out waiting for the condition.');
}

function translateX(element: HTMLElement): number {
	return new DOMMatrixReadOnly(getComputedStyle(element).transform).m41;
}

interface Sample {
	t: number;
	x: number;
	width: number;
	opacity: number;
	visibility: string;
	left: number;
}

/** Records the pane and scrim every frame for `ms`. */
async function record(drawer: Drawer, ms: number): Promise<Sample[]> {
	const samples: Sample[] = [];
	const start = performance.now();
	while (performance.now() - start < ms) {
		samples.push({
			t: performance.now() - start,
			x: translateX(drawer.pane),
			width: drawer.pane.getBoundingClientRect().width,
			left: drawer.pane.getBoundingClientRect().left,
			opacity: Number(getComputedStyle(drawer.scrim).opacity),
			visibility: getComputedStyle(drawer.shell).visibility,
		});
		await frame();
	}
	return samples;
}

describe('mobile drawer motion', () => {
	it('slides the pane in from the left with a fixed width and fades the scrim in', async () => {
		const drawer = await mountDrawer({ open: false });
		const paneWidth = drawer.pane.getBoundingClientRect().width;
		expect(paneWidth).toBeGreaterThan(0);
		expect(translateX(drawer.pane)).toBeCloseTo(-paneWidth, 0);

		drawer.sidebar.setOpen(true);
		const samples = await record(drawer, 450);

		const early = samples.find((s) => s.t > 40)!;
		expect(early.x).toBeLessThan(-1);
		expect(early.x).toBeGreaterThan(-paneWidth + 1);
		expect(samples.at(-1)!.x).toBe(0);
		expect(new Set(samples.map((s) => s.width))).toEqual(new Set([paneWidth]));
		expect(early.opacity).toBeGreaterThan(0);
		expect(early.opacity).toBeLessThan(1);
		expect(samples.at(-1)!.opacity).toBe(1);
	});

	it('keeps the drawer visible and on screen while it slides out, then hides it', async () => {
		const drawer = await mountDrawer({ open: true });
		const paneWidth = drawer.pane.getBoundingClientRect().width;

		drawer.sidebar.setOpen(false);
		expect(getComputedStyle(drawer.shell).pointerEvents).toBe('none');
		expect(drawer.pane.hasAttribute('inert')).toBe(true);
		const samples = await record(drawer, 450);

		const mid = samples.find((s) => s.t > 60 && s.t < 120)!;
		expect(mid.visibility).toBe('visible');
		expect(mid.left).toBeGreaterThan(-paneWidth + 1);
		expect(mid.x).toBeLessThan(0);
		expect(mid.opacity).toBeGreaterThan(0);
		expect(mid.opacity).toBeLessThan(1);
		const last = samples.at(-1)!;
		expect(last.visibility).toBe('hidden');
		expect(last.x).toBeCloseTo(-paneWidth, 0);
		expect(last.opacity).toBe(0);
		expect(new Set(samples.map((s) => s.width))).toEqual(new Set([paneWidth]));
	});

	it('takes longer to enter than to exit', async () => {
		const drawer = await mountDrawer({ open: false });
		drawer.sidebar.setOpen(true);
		const entering = await record(drawer, 450);
		drawer.sidebar.setOpen(false);
		const leaving = await record(drawer, 450);

		const settledAt = (samples: Sample[], done: (s: Sample) => boolean) => samples.find(done)!.t;
		const enter = settledAt(entering, (s) => s.x === 0);
		const exit = settledAt(leaving, (s) => s.visibility === 'hidden');
		expect(enter).toBeGreaterThan(exit);
		expect(exit).toBeGreaterThan(150);
		expect(exit).toBeLessThan(260);
	});

	it('slides the right-side drawer in from the right', async () => {
		const drawer = await mountDrawer({ open: false, side: 'right' });
		const paneWidth = drawer.pane.getBoundingClientRect().width;
		expect(translateX(drawer.pane)).toBeCloseTo(paneWidth, 0);

		drawer.sidebar.setOpen(true);
		await frame();
		pauseTransitionsAt(drawer.pane, 80);
		const x = translateX(drawer.pane);
		expect(x).toBeGreaterThan(1);
		expect(x).toBeLessThan(paneWidth);
	});

	it('reverses from the current position when toggled mid-transition', async () => {
		const drawer = await mountDrawer({ open: false });
		drawer.sidebar.setOpen(true);
		await frame();
		pauseTransitionsAt(drawer.pane, 100);
		const before = translateX(drawer.pane);
		drawer.sidebar.setOpen(false);
		await frame();
		const after = translateX(drawer.pane);
		expect(before).toBeLessThan(0);
		expect(Math.abs(after - before)).toBeLessThan(40);
		pauseTransitionsAt(drawer.pane, 100);
		expect(translateX(drawer.pane)).toBeLessThan(after);
	});

	it('does not play an animation on first paint', async () => {
		const host = mount(
			<RuiSidebarProvider
				sidebar={
					<RuiSidebar id="first" collapsible="full" defaultOpen mobileBreakpoint={100_000} label="First">
						<span>Nav</span>
					</RuiSidebar>
				}
			>
				<RuiSidebarInset id="main">
					<p>Content</p>
				</RuiSidebarInset>
			</RuiSidebarProvider>,
		);
		const shell = host.querySelector('[data-ref="root"]') as HTMLElement;
		expect(getComputedStyle(shell).visibility).toBe('visible');
		await waitUntil(() => shell.getAttribute('data-mobile') === 'true');
		const pane = host.querySelector('[data-ref="pane"]') as HTMLElement;
		const seen = new Set<string>();
		for (let i = 0; i < 8; i += 1) {
			seen.add(`${getComputedStyle(shell).visibility}:${translateX(pane)}`);
			await frame();
		}
		expect(seen.size).toBe(1);
		expect([...seen][0]).toMatch(/^hidden:-\d/);
	});

	it('does not animate when the viewport crosses the breakpoint', async () => {
		const drawer = await mountDrawer({ open: false, breakpoint: 100_000 });
		const host = drawer.sidebar;
		host.mobileBreakpoint = 1;
		await frame();
		await frame();
		const shell = drawer.shell;
		expect(shell.getAttribute('data-mobile')).not.toBe('true');
		await waitUntil(() => shell.hasAttribute('data-motion'));

		host.mobileBreakpoint = 100_000;
		await frame();
		expect(shell.getAttribute('data-mobile')).toBe('true');
		expect(shell.hasAttribute('data-motion')).toBe(false);
		const paneWidth = drawer.pane.getBoundingClientRect().width;
		expect(translateX(drawer.pane)).toBeCloseTo(-paneWidth, 0);
		expect(getComputedStyle(drawer.shell).visibility).toBe('hidden');
		await waitUntil(() => shell.hasAttribute('data-motion'));
	});

	it('fades instead of sliding when reduced motion is requested', async () => {
		await cdp().send('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		});
		const drawer = await mountDrawer({ open: false });
		expect(translateX(drawer.pane)).toBe(0);

		drawer.sidebar.setOpen(true);
		const samples = await record(drawer, 300);
		expect(new Set(samples.map((s) => s.x))).toEqual(new Set([0]));
		expect(samples.at(-1)!.opacity).toBe(1);
		expect(Number(getComputedStyle(drawer.pane).opacity)).toBe(1);
	});

	it('takes the scrim out of the accessibility tree once closed', async () => {
		const drawer = await mountDrawer({ open: true });
		expect(getComputedStyle(drawer.scrim).visibility).toBe('visible');
		drawer.sidebar.setOpen(false);
		await frame();
		await animationsFinished(drawer.scrim, { subtree: true });
		expect(getComputedStyle(drawer.scrim).visibility).toBe('hidden');
		drawer.scrim.focus();
		expect(document.activeElement).not.toBe(drawer.scrim);
	});
});

describe('RuiSidebar mobile drawer focus with its styles', () => {
	it('returns focus to the inset trigger that opened it', async () => {
		const host = mount(
			<RuiSidebarProvider
				sidebar={
					<RuiSidebar id="focus-drawer" collapsible="full" mobileBreakpoint={10_000}>
						<button id="focus-item">Item</button>
					</RuiSidebar>
				}
			>
				<RuiSidebarInset id="focus-main">
					<RuiSidebarTrigger placement="inset" controls="focus-drawer" />
				</RuiSidebarInset>
			</RuiSidebarProvider>,
		);
		await frame();
		const trigger = host.querySelector('rui-sidebar-trigger button') as HTMLButtonElement;
		trigger.focus();
		trigger.click();
		await expect.poll(() => document.activeElement?.id).toBe('focus-item');

		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await frame();
		expect(document.activeElement).toBe(trigger);
	});
});

it('keeps the pane at the pointer during a resize drag', async () => {
	const { innerWidth: windowWidth, innerHeight: windowHeight } = window;
	await page.viewport(1200, 800);
	cleanups.push(() => void page.viewport(windowWidth, windowHeight));
	const host = mount(<RuiSidebar id="pane" collapsible="icon" resizable mobileBreakpoint={0} label="Pane" />);
	const pane = host.querySelector('[data-ref="pane"]') as HTMLElement;
	const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
	await waitUntil(() => !handle.hidden);
	await animationsFinished(pane);
	const width = pane.getBoundingClientRect().width;
	const pointer = (target: EventTarget, type: string, x: number) =>
		target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x }));

	pointer(handle, 'pointerdown', 100);
	pointer(document, 'pointermove', 160);
	expect(pane.getBoundingClientRect().width).toBe(width + 60);
	pointer(document, 'pointerup', 160);
	expect(host.querySelector('[data-dragging]')).toBeNull();
});

/** @remarks A frame has its own element registry, so `rui-sidebar` stays undefined in it, as before its script loads. */
it('shows no pane or handle on a narrow screen before the script has run', async () => {
	const frameElement = document.createElement('iframe');
	frameElement.style.width = '600px';
	document.body.append(frameElement);
	cleanups.push(() => frameElement.remove());
	const inside = frameElement.contentDocument!;
	inside.head.append(...Array.from(document.querySelectorAll('style'), (style) => style.cloneNode(true)));
	inside.body.innerHTML = mount(<RuiSidebar id="pane" collapsible="icon" resizable label="Pane" />).innerHTML;
	const handle = inside.querySelector('[data-ref="handle"]') as HTMLElement;
	handle.hidden = false;

	const { getComputedStyle: styleOf } = frameElement.contentWindow!;
	expect(styleOf(handle).display).toBe('none');
	expect(inside.querySelector('[data-ref="pane"]')!.getBoundingClientRect().width).toBe(0);
});

it('shows its pane and handle on a narrow screen that its breakpoint makes desktop', async () => {
	expect(innerWidth).toBeLessThan(768);
	const host = mount(<RuiSidebar id="pane" collapsible="icon" resizable mobileBreakpoint={0} label="Pane" />);
	const pane = host.querySelector('[data-ref="pane"]') as HTMLElement;
	const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
	await waitUntil(() => !handle.hidden);
	await animationsFinished(pane);

	expect(pane.getBoundingClientRect().width).toBe(256);
	expect(handle.getBoundingClientRect().width).toBeGreaterThan(0);
});
