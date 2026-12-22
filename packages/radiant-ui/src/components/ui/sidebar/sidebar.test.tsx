import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoot, type JsxRenderable, type JsxRoot } from '@ecopages/jsx';
import { userEvent } from 'storybook/test';
import { RuiTooltip } from '../tooltip/tooltip';
import {
	RuiSidebar,
	RuiSidebarTrigger,
	RuiSidebarProvider,
	RuiSidebarHeader,
	RuiSidebarContent,
	RuiSidebarFooter,
	RuiSidebarSeparator,
	RuiSidebarGroup,
	RuiSidebarGroupLabel,
	RuiSidebarGroupAction,
	RuiSidebarMenu,
	RuiSidebarMenuItem,
	RuiSidebarMenuButton,
	RuiSidebarInset,
	type RuiSidebarViewProps,
} from './sidebar';

type SidebarEl = HTMLElement & {
	toggle: () => void;
	setOpen: (next: boolean) => void;
	isMobile: boolean;
	mobileBreakpoint: number;
};

function mount(element: JsxRenderable): { host: HTMLElement; cleanup: () => void } {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root: JsxRoot = createRoot(host);
	root.render(element);
	return {
		host,
		cleanup: () => {
			root.unmount();
			host.remove();
		},
	};
}

function tick(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Wait for deferred JSX props + sidebar microtask setup. */
async function settled(): Promise<void> {
	await Promise.resolve();
	await tick();
}

function paneWidthVar(host: HTMLElement): string {
	return (host.querySelector('[data-ref="root"]') as HTMLElement).style.getPropertyValue('--rui-sidebar-pane-width');
}

afterEach(() => {
	vi.restoreAllMocks();
});

/** Desktop shell — disable matchMedia mobile so tests are viewport-independent. */
function mountDesktopSidebar(
	sidebar: JsxRenderable,
	inset?: JsxRenderable,
): { host: HTMLElement; cleanup: () => void } {
	return mount(
		<RuiSidebarProvider sidebar={sidebar}>
			{inset ?? (
				<RuiSidebarInset id="main">
					<p>Content</p>
				</RuiSidebarInset>
			)}
		</RuiSidebarProvider>,
	);
}

/** Force mobile via a breakpoint larger than any realistic viewport. */
function mountMobileSidebar(props: {
	collapsible?: 'off' | 'icon' | 'full';
	open?: boolean;
	children?: JsxRenderable;
}): { host: HTMLElement; sidebar: SidebarEl; cleanup: () => void } {
	const { host, cleanup } = mount(
		<RuiSidebarProvider
			sidebar={
				<RuiSidebar
					id="primary-sidebar"
					collapsible={props.collapsible ?? 'icon'}
					open={props.open ?? true}
					mobileBreakpoint={10_000}
					label="Primary"
				>
					{props.children ?? <span>Nav item</span>}
				</RuiSidebar>
			}
		>
			<RuiSidebarInset id="main">
				<p>Content</p>
				<RuiSidebarTrigger placement="inset" controls="primary-sidebar" triggerLabel="Toggle sidebar" />
			</RuiSidebarInset>
		</RuiSidebarProvider>,
	);
	const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
	return { host, sidebar, cleanup };
}

describe('RuiSidebar landmark name', () => {
	it('names the complementary landmark and leaves the roleless pane unlabelled', async () => {
		const { host, cleanup } = mountDesktopSidebar(
			<RuiSidebar id="filters-sidebar" mobileBreakpoint={0} label="Filters">
				<span>Body</span>
			</RuiSidebar>,
		);
		await settled();

		const landmark = host.querySelector('[role="complementary"]') as HTMLElement;
		expect(landmark.getAttribute('aria-label')).toBe('Filters');
		expect(host.querySelector('[data-ref="pane"]')?.hasAttribute('aria-label')).toBe(false);

		cleanup();
	});
});

describe('RuiSidebar composition', () => {
	it('renders header, content, footer, and groups', async () => {
		const { host, cleanup } = mountDesktopSidebar(
			<RuiSidebar id="primary-sidebar" mobileBreakpoint={0} label="Primary">
				<RuiSidebarHeader aria-label="Header">
					<span>Brand</span>
				</RuiSidebarHeader>
				<RuiSidebarContent aria-label="Main">
					<RuiSidebarGroup aria-label="Workspace">
						<RuiSidebarGroupLabel>Workspace</RuiSidebarGroupLabel>
						<RuiSidebarMenu aria-label="Workspace links">
							<RuiSidebarMenuItem>
								<RuiSidebarMenuButton as="a" href="/" isActive tooltip="Dashboard">
									<span>Dashboard</span>
								</RuiSidebarMenuButton>
							</RuiSidebarMenuItem>
						</RuiSidebarMenu>
						<RuiSidebarSeparator aria-label="Section divider" />
						<RuiSidebarGroupAction aria-label="Add">
							<span>+</span>
						</RuiSidebarGroupAction>
					</RuiSidebarGroup>
				</RuiSidebarContent>
				<RuiSidebarFooter>
					<span>Footer</span>
				</RuiSidebarFooter>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar')!;
		const header = host.querySelector('.rui-sidebar__header')!;
		const content = host.querySelector('.rui-sidebar__content')!;
		const footer = host.querySelector('.rui-sidebar__footer')!;
		const group = host.querySelector('.rui-sidebar__group')!;
		const menu = host.querySelector('.rui-sidebar__menu')!;
		const link = host.querySelector('a')!;
		const inset = host.querySelector('main')!;

		expect(sidebar.getAttribute('role')).toBe('complementary');
		expect(sidebar.id).toBe('primary-sidebar');
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(header.textContent).toContain('Brand');
		expect(content.querySelector('.rui-sidebar__group-label')?.textContent).toBe('Workspace');
		expect(group.getAttribute('aria-label')).toBe('Workspace');
		expect(menu.tagName.toLowerCase()).toBe('ul');
		expect(link.getAttribute('aria-current')).toBe('page');
		expect(link.getAttribute('title')).toBe('Dashboard');
		expect(footer.textContent).toContain('Footer');
		expect(inset.id).toBe('main');

		cleanup();
	});

	it('keeps pane content visible when expanded', async () => {
		const { host, cleanup } = mountDesktopSidebar(
			<RuiSidebar id="primary-sidebar" collapsible="icon" mobileBreakpoint={0} label="Primary">
				<span data-testid="nav-label">Dashboard</span>
			</RuiSidebar>,
			<RuiSidebarInset id="main">
				<p data-testid="main-copy">Main content</p>
			</RuiSidebarInset>,
		);

		await settled();

		const nav = host.querySelector('[data-testid="nav-label"]') as HTMLElement;
		const main = host.querySelector('[data-testid="main-copy"]') as HTMLElement;
		const pane = host.querySelector('[data-ref="pane"]') as HTMLElement;

		expect(nav.isConnected).toBe(true);
		expect(nav.textContent).toBe('Dashboard');
		expect(main.isConnected).toBe(true);
		expect(pane.hasAttribute('inert')).toBe(false);
		expect(paneWidthVar(host)).not.toBe('0px');
		expect(host.querySelector('rui-sidebar')?.getAttribute('data-mobile')).toBe('false');

		cleanup();
	});

	it('toggles data-state via toggle() when collapsible', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="primary-sidebar" collapsible="icon" mobileBreakpoint={0} label="Primary">
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		const root = host.querySelector('[data-ref="root"]') as HTMLElement;
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(root.getAttribute('data-state')).toBe('expanded');

		sidebar.toggle();
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect(root.getAttribute('data-state')).toBe('collapsed');
		sidebar.toggle();
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(root.getAttribute('data-state')).toBe('expanded');

		cleanup();
	});

	it('setOpen collapses icon mode to the icon rail width', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="primary-sidebar" collapsible="icon" defaultWidth={256} mobileBreakpoint={0} label="Primary">
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;

		sidebar.setOpen(false);
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect(paneWidthVar(host)).toBe('48px');
		expect(sidebar.getAttribute('data-pane-width')).toBe('48');

		sidebar.setOpen(true);
		await settled();
		expect(paneWidthVar(host)).toBe('256px');

		cleanup();
	});

	it('setOpen fully hides the pane when collapsible is full', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="primary-sidebar" collapsible="full" open={true} mobileBreakpoint={0} label="Primary">
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;

		sidebar.setOpen(false);
		await settled();

		const pane = host.querySelector('[data-ref="pane"]') as HTMLElement;
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect(paneWidthVar(host)).toBe('0px');
		expect(pane.hasAttribute('inert')).toBe(true);

		cleanup();
	});

	it('keeps the inactive resize handle hidden by default', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="primary-sidebar" collapsible="off" mobileBreakpoint={0} label="Primary">
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		expect(host.querySelector('[data-ref="handle"]')?.hasAttribute('hidden')).toBe(true);

		cleanup();
	});

	it('starts collapsed when defaultOpen is explicitly false', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar
				id="primary-sidebar"
				collapsible="full"
				defaultOpen={false}
				mobileBreakpoint={0}
				label="Primary"
			>
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect((host.querySelector('[data-ref="pane"]') as HTMLElement).hasAttribute('inert')).toBe(true);

		cleanup();
	});

	it('does not change uncontrolled state when defaultOpen changes after initialization', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar
				id="primary-sidebar"
				collapsible="full"
				defaultOpen={false}
				mobileBreakpoint={0}
				label="Primary"
			>
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl & { defaultOpen: boolean };
		sidebar.defaultOpen = true;
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect((host.querySelector('[data-ref="pane"]') as HTMLElement).hasAttribute('inert')).toBe(true);

		cleanup();
	});

	it('updates pane width var on keyboard resize', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar
				id="primary-sidebar"
				collapsible="off"
				defaultWidth={220}
				resizable
				mobileBreakpoint={0}
				label="Primary"
			>
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
		expect(handle).not.toBeNull();
		const before = paneWidthVar(host);

		handle.focus();
		handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

		const after = paneWidthVar(host);
		expect(Number.parseFloat(after)).toBeGreaterThan(Number.parseFloat(before));

		cleanup();
	});

	it.each([
		['left', 'ltr', 'ArrowRight'],
		['right', 'ltr', 'ArrowLeft'],
		['left', 'rtl', 'ArrowLeft'],
		['right', 'rtl', 'ArrowRight'],
	] as const)(
		'moves the separator of the %s pane in a %s layout: %s widens it and the other arrow narrows it',
		async (side, dir, widenKey) => {
			const { host, cleanup } = mount(
				<RuiSidebar
					id="primary-sidebar"
					side={side}
					collapsible="icon"
					defaultWidth={300}
					resizable
					mobileBreakpoint={0}
					label="Primary"
				>
					<span>content</span>
				</RuiSidebar>,
			);
			host.dir = dir;
			await settled();
			const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
			const narrowKey = widenKey === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
			const press = (key: string) => handle.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

			const start = Number.parseFloat(paneWidthVar(host));

			handle.focus();
			press(widenKey);
			expect(Number.parseFloat(paneWidthVar(host))).toBeGreaterThan(start);

			press(narrowKey);
			press(narrowKey);
			expect(Number.parseFloat(paneWidthVar(host))).toBeLessThan(start);
			cleanup();
		},
	);

	it.each([
		['left', 'ltr', 40, 1],
		['right', 'ltr', 40, -1],
		['left', 'rtl', 40, -1],
		['right', 'rtl', 40, 1],
	] as const)(
		'resizes the %s pane in a %s layout with a pointer drag and stops on release',
		async (side, dir, travel, sign) => {
			const { host, cleanup } = mount(
				<RuiSidebar
					id="primary-sidebar"
					side={side}
					collapsible="icon"
					defaultWidth={300}
					resizable
					mobileBreakpoint={0}
					label="Primary"
				>
					<span>content</span>
				</RuiSidebar>,
			);
			host.dir = dir;
			await settled();
			const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
			const pointer = (target: EventTarget, type: string, x: number) =>
				target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x }));

			const start = Number.parseFloat(paneWidthVar(host));
			const expected = `${start + sign * travel}px`;
			pointer(handle, 'pointerdown', 100);
			pointer(document, 'pointermove', 100 + travel);
			expect(paneWidthVar(host)).toBe(expected);

			pointer(document, 'pointerup', 100 + travel);
			pointer(document, 'pointermove', 100 + travel * 2);
			expect(paneWidthVar(host)).toBe(expected);

			cleanup();
		},
	);

	it('resizes with a handle that arrives after the host connected', async () => {
		const container = document.createElement('div');
		const root = createRoot(container);
		root.render(
			<RuiSidebar
				id="primary-sidebar"
				collapsible="off"
				defaultWidth={220}
				resizable
				mobileBreakpoint={0}
				label="Primary"
			>
				<span>content</span>
			</RuiSidebar>,
		);
		await settled();
		const sidebar = container.querySelector('rui-sidebar') as HTMLElement;
		const children = [...sidebar.childNodes];
		sidebar.replaceChildren();
		document.body.append(sidebar);
		sidebar.append(...children);
		await settled();

		const handle = sidebar.querySelector('[data-ref="handle"]') as HTMLElement;
		const pointer = (target: EventTarget, type: string, x: number) =>
			target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x }));
		const start = Number.parseFloat(paneWidthVar(sidebar));
		pointer(handle, 'pointerdown', 100);
		pointer(document, 'pointermove', 140);
		pointer(document, 'pointerup', 140);

		expect(Number.parseFloat(paneWidthVar(sidebar))).toBe(start + 40);
		root.unmount();
		sidebar.remove();
	});

	it.each(['replaced', 'removed and added back later'])(
		'resizes with a handle that is %s after connect',
		async (change) => {
			const { host, cleanup } = mount(
				<RuiSidebar
					id="primary-sidebar"
					collapsible="off"
					defaultWidth={220}
					resizable
					mobileBreakpoint={0}
					label="Primary"
				>
					<span>content</span>
				</RuiSidebar>,
			);
			await settled();
			const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
			const fresh = handle.cloneNode(true) as HTMLElement;
			if (change === 'replaced') {
				handle.replaceWith(fresh);
			} else {
				const marker = document.createComment('');
				handle.replaceWith(marker);
				await settled();
				marker.replaceWith(fresh);
			}
			const pointer = (target: EventTarget, type: string, x: number) =>
				target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x }));

			const start = Number.parseFloat(paneWidthVar(host));
			pointer(fresh, 'pointerdown', 100);
			pointer(document, 'pointermove', 140);
			pointer(document, 'pointerup', 140);

			expect(Number.parseFloat(paneWidthVar(host))).toBe(start + 40);
			cleanup();
		},
	);

	it('reflects the right-side orientation', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="primary-sidebar" side="right" mobileBreakpoint={0} label="Primary">
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar')!;
		expect(sidebar.getAttribute('data-side')).toBe('right');

		cleanup();
	});

	it('emits rui-sidebar-toggle with detail { open, state }', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="primary-sidebar" collapsible="icon" mobileBreakpoint={0} label="Primary">
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		const emissions: Array<{ open: boolean; state: string }> = [];
		sidebar.addEventListener('rui-sidebar-toggle', (event) => {
			emissions.push((event as CustomEvent<{ open: boolean; state: string }>).detail);
		});

		sidebar.toggle();
		sidebar.toggle();

		expect(emissions).toEqual([
			{ open: false, state: 'collapsed' },
			{ open: true, state: 'expanded' },
		]);

		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		cleanup();
	});

	it('keyboard resizes the pane on the handle', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar
				id="primary-sidebar"
				collapsible="off"
				defaultWidth={220}
				resizable
				mobileBreakpoint={0}
				label="Primary"
			>
				<span>content</span>
			</RuiSidebar>,
		);

		await settled();

		const sidebar = host.querySelector('rui-sidebar') as HTMLElement;
		const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
		expect(handle).not.toBeNull();
		const before = Number(sidebar.getAttribute('data-pane-width') ?? '0');

		handle.focus();
		handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

		const after = Number(sidebar.getAttribute('data-pane-width') ?? '0');
		expect(after).toBeGreaterThan(before);

		cleanup();
	});
});

describe('RuiSidebar shortcut', () => {
	const press = (target: EventTarget = document, key = 'b') => {
		const event = new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true });
		target.dispatchEvent(event);
		return event;
	};
	const stateOf = (id: string) => document.getElementById(id)?.getAttribute('data-state');

	async function mountSidebar(props: Partial<RuiSidebarViewProps>) {
		const { host, cleanup } = mount(
			<>
				<textarea id="editor"></textarea>
				<RuiSidebar id="one" collapsible="icon" mobileBreakpoint={0} label="One" {...props}>
					<span>content</span>
				</RuiSidebar>
			</>,
		);
		await settled();
		return { host, sidebar: host.querySelector('#one') as SidebarEl & { shortcut: string }, cleanup };
	}

	it('binds no key by default', async () => {
		const { cleanup } = await mountSidebar({});

		expect(press().defaultPrevented).toBe(false);
		expect(stateOf('one')).toBe('expanded');
		cleanup();
	});

	it('toggles on its key and takes the key', async () => {
		const { cleanup } = await mountSidebar({ shortcut: 'mod+b' });

		expect(press().defaultPrevented).toBe(true);
		expect(stateOf('one')).toBe('collapsed');
		press();
		expect(stateOf('one')).toBe('expanded');
		cleanup();
	});

	it('leaves alone a key pressed in a text field or already handled', async () => {
		const { host, cleanup } = await mountSidebar({ shortcut: 'mod+b' });

		press(host.querySelector('#editor')!);
		expect(stateOf('one')).toBe('expanded');

		host.addEventListener('keydown', (event) => event.preventDefault());
		press(host);
		expect(stateOf('one')).toBe('expanded');
		cleanup();
	});

	it('never hides a pane with collapsible off on desktop, and leaves the key to the page', async () => {
		const { cleanup } = await mountSidebar({ shortcut: 'mod+b', collapsible: 'off' });

		expect(press().defaultPrevented).toBe(false);
		expect(stateOf('one')).toBe('expanded');
		cleanup();
	});

	it('toggles the mobile drawer with collapsible off', async () => {
		const { cleanup } = await mountSidebar({ shortcut: 'mod+b', collapsible: 'off', mobileBreakpoint: 100_000 });

		press();
		expect(stateOf('one')).toBe('expanded');
		press();
		expect(stateOf('one')).toBe('collapsed');
		cleanup();
	});

	it('toggles once after the sidebar moves in the page', async () => {
		const { host, sidebar, cleanup } = await mountSidebar({ shortcut: 'mod+b' });
		host.append(sidebar);
		await settled();

		press();
		expect(stateOf('one')).toBe('collapsed');
		cleanup();
	});

	it('gives each sidebar its own key', async () => {
		const { cleanup } = await mountSidebar({ shortcut: 'mod+b' });
		const second = mount(
			<RuiSidebar id="two" collapsible="icon" mobileBreakpoint={0} shortcut="mod+j" label="Two" />,
		);
		await settled();

		press(document, 'j');
		expect([stateOf('one'), stateOf('two')]).toEqual(['expanded', 'collapsed']);
		second.cleanup();
		cleanup();
	});

	it('follows a changed key and lets go of it when removed', async () => {
		const { sidebar, cleanup } = await mountSidebar({ shortcut: 'mod+b' });
		sidebar.shortcut = 'mod+j';
		await settled();

		press();
		expect(stateOf('one')).toBe('expanded');
		press(document, 'j');
		expect(stateOf('one')).toBe('collapsed');

		cleanup();
		expect(press(document, 'j').defaultPrevented).toBe(false);
	});
});

describe('RuiSidebar mobile drawer', () => {
	it('starts closed on mobile by default', async () => {
		const { host, cleanup } = mount(
			<RuiSidebarProvider
				sidebar={
					<RuiSidebar id="primary-sidebar" collapsible="full" mobileBreakpoint={10_000} label="Primary">
						<span>Navigation</span>
					</RuiSidebar>
				}
			>
				<RuiSidebarInset id="main">
					<p>Content</p>
				</RuiSidebarInset>
			</RuiSidebarProvider>,
		);
		await settled();

		expect(host.querySelector('rui-sidebar')?.getAttribute('data-state')).toBe('collapsed');

		cleanup();
	});

	it('enters mobile mode when the viewport is below the breakpoint', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({ collapsible: 'icon' });
		await settled();

		expect(sidebar.getAttribute('data-mobile')).toBe('true');
		expect(host.querySelector('[data-ref="root"]')?.getAttribute('data-mobile')).toBe('true');

		cleanup();
	});

	it('places the scrim before the pane so the backdrop cannot cover content', async () => {
		const { host, cleanup } = mountMobileSidebar({ collapsible: 'full', open: true });
		await settled();

		const root = host.querySelector('[data-ref="root"]') as HTMLElement;
		const children = Array.from(root.children);
		const scrimIndex = children.findIndex((el) => el.getAttribute('data-ref') === 'scrim');
		const paneIndex = children.findIndex((el) => el.getAttribute('data-ref') === 'pane');

		expect(scrimIndex).toBeGreaterThanOrEqual(0);
		expect(paneIndex).toBeGreaterThan(scrimIndex);

		cleanup();
	});

	it('shows the scrim when the mobile drawer is open', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({ collapsible: 'full', open: true });
		await settled();

		const scrim = host.querySelector('[data-ref="scrim"]') as HTMLButtonElement;
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(scrim.hasAttribute('hidden')).toBe(false);

		cleanup();
	});

	it('zeros pane width and inerts the pane when the mobile drawer closes', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({ collapsible: 'icon', open: true });
		await settled();

		sidebar.setOpen(false);
		await settled();

		const pane = host.querySelector('[data-ref="pane"]') as HTMLElement;

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect(paneWidthVar(host)).toBe('0px');
		expect(sidebar.getAttribute('data-pane-width')).toBe('0');
		expect(pane.hasAttribute('inert')).toBe(true);

		cleanup();
	});

	it('reopens the mobile drawer', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({ collapsible: 'icon', open: false });
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		sidebar.setOpen(true);
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(paneWidthVar(host)).not.toBe('0px');

		cleanup();
	});

	it('closes the mobile drawer when the scrim is clicked', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({ collapsible: 'full', open: true });
		await settled();

		const scrim = host.querySelector('[data-ref="scrim"]') as HTMLButtonElement;
		scrim.click();
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		cleanup();
	});

	it('closes the mobile drawer when a navigation link is clicked', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({
			collapsible: 'full',
			open: true,
			children: (
				<RuiSidebarContent aria-label="Navigation">
					<RuiSidebarMenu>
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/installation">
								Installation
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
					</RuiSidebarMenu>
				</RuiSidebarContent>
			),
		});
		await settled();

		const link = host.querySelector('a.rui-sidebar__menu-button') as HTMLAnchorElement;
		link.addEventListener('click', (event) => event.preventDefault());
		link.click();
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		cleanup();
	});

	it('closes the mobile drawer on Escape', async () => {
		const { sidebar, cleanup } = mountMobileSidebar({ collapsible: 'full', open: true });
		await settled();

		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		cleanup();
	});

	it('takes focus and holds the page while the mobile drawer is open, and returns focus on Escape', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({
			open: false,
			children: <button id="item">Item</button>,
		});
		await settled();
		const trigger = host.querySelector('rui-sidebar-trigger button') as HTMLButtonElement;
		trigger.focus();
		trigger.click();
		await settled();

		const shell = host.querySelector('[data-ref="root"]') as HTMLElement;
		expect(document.activeElement).toBe(host.querySelector('#item'));
		expect(shell.getAttribute('role')).toBe('dialog');
		expect(shell.getAttribute('aria-modal')).toBe('true');
		expect(trigger.closest('[inert]')).not.toBeNull();

		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect(document.activeElement).toBe(trigger);
		expect(trigger.closest('[inert]')).toBeNull();
		expect(shell.hasAttribute('role')).toBe(false);

		cleanup();
	});

	it('gives Escape to a tooltip open inside the mobile drawer first', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({
			open: true,
			children: (
				<RuiTooltip content="Tip" delay={0}>
					<button id="tipped">T</button>
				</RuiTooltip>
			),
		});
		await settled();
		(host.querySelector('#tipped') as HTMLElement).blur();
		(host.querySelector('#tipped') as HTMLElement).focus();
		const tip = host.querySelector('[role="tooltip"]') as HTMLElement;
		await expect.poll(() => tip.hidden).toBe(false);

		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settled();
		expect(tip.hidden).toBe(true);
		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		cleanup();
	});

	it('releases the page and leaves focus in place when the viewport grows while open', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({
			open: false,
			children: <button id="item">Item</button>,
		});
		await settled();
		const trigger = host.querySelector('rui-sidebar-trigger button') as HTMLButtonElement;
		trigger.focus();
		trigger.click();
		await settled();
		const item = host.querySelector('#item') as HTMLElement;
		expect(document.activeElement).toBe(item);
		expect(trigger.closest('[inert]')).not.toBeNull();
		expect(document.documentElement.style.overflow).toBe('hidden');

		sidebar.mobileBreakpoint = 1;
		await settled();
		expect(sidebar.isMobile).toBe(false);
		expect(document.activeElement).toBe(item);
		expect(trigger.closest('[inert]')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
		expect(host.querySelector('[aria-modal]')).toBeNull();

		cleanup();
	});

	it('takes focus itself when the pane holds nothing focusable', async () => {
		const { host, cleanup } = mountMobileSidebar({ open: true, children: <span>Loading</span> });
		await settled();
		expect(document.activeElement).toBe(host.querySelector('[data-ref="root"]'));

		cleanup();
	});

	it('releases the page when removed while the mobile drawer is open', async () => {
		const outside = document.body.appendChild(document.createElement('button'));
		const { sidebar, cleanup } = mountMobileSidebar({ open: true });
		await settled();
		expect(outside.inert).toBe(true);
		sidebar.remove();
		await settled();

		expect(outside.inert).toBe(false);
		expect(document.documentElement.style.overflow).toBe('');
		outside.remove();
		cleanup();
	});

	it('keeps the resize handle hidden in mobile mode', async () => {
		const { host, cleanup } = mountMobileSidebar({ collapsible: 'off', open: true });
		await settled();

		expect(host.querySelector('[data-ref="handle"]')?.hasAttribute('hidden')).toBe(true);

		cleanup();
	});

	it('trigger toggles the mobile drawer open and closed', async () => {
		const { host, sidebar, cleanup } = mountMobileSidebar({ collapsible: 'icon', open: true });
		await settled();

		const trigger = host.querySelector('rui-sidebar-trigger button') as HTMLButtonElement;
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(trigger.getAttribute('aria-expanded')).toBe('true');

		await userEvent.click(trigger);
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');

		await userEvent.click(trigger);
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(trigger.getAttribute('aria-expanded')).toBe('true');

		cleanup();
	});

	it('stays collapsed when it moves in the page', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="moved" collapsible="icon" mobileBreakpoint={0} label="Moved" />,
		);
		await settled();
		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		sidebar.setOpen(false);
		host.append(sidebar);
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		cleanup();
	});

	it('starts closed when it returns to the page in mobile mode', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="moved" collapsible="icon" mobileBreakpoint={0} label="Moved" />,
		);
		await settled();
		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		sidebar.remove();
		sidebar.mobileBreakpoint = 100_000;
		await settled();
		host.append(sidebar);
		await settled();

		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		cleanup();
	});

	it('still closes when entering mobile mode after it moved in the page', async () => {
		const { host, cleanup } = mount(
			<RuiSidebar id="moved" collapsible="icon" mobileBreakpoint={0} label="Moved" />,
		);
		await settled();
		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		host.append(sidebar);
		await settled();

		sidebar.mobileBreakpoint = 100_000;
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');
		cleanup();
	});

	it('closes when entering mobile mode', async () => {
		const { host, cleanup } = mountDesktopSidebar(
			<RuiSidebar id="primary-sidebar" collapsible="off" mobileBreakpoint={0} label="Primary">
				<span>Navigation</span>
			</RuiSidebar>,
		);
		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		expect(sidebar.getAttribute('data-mobile')).toBe('false');
		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		sidebar.mobileBreakpoint = 10_000;
		await settled();

		expect(sidebar.getAttribute('data-mobile')).toBe('true');
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		cleanup();
	});

	it('stays open when entering mobile if mobileDefaultOpen is true', async () => {
		const { host, cleanup } = mountDesktopSidebar(
			<RuiSidebar
				id="primary-sidebar"
				collapsible="off"
				mobileBreakpoint={0}
				mobileDefaultOpen={true}
				label="Primary"
			>
				<span>Navigation</span>
			</RuiSidebar>,
		);
		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		sidebar.mobileBreakpoint = 10_000;
		await settled();

		expect(sidebar.getAttribute('data-mobile')).toBe('true');
		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		cleanup();
	});

	it('does not override a controlled open when entering mobile', async () => {
		const { host, cleanup } = mountDesktopSidebar(
			<RuiSidebar id="primary-sidebar" collapsible="off" mobileBreakpoint={0} open={true} label="Primary">
				<span>Navigation</span>
			</RuiSidebar>,
		);
		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		sidebar.mobileBreakpoint = 10_000;
		await settled();

		expect(sidebar.getAttribute('data-mobile')).toBe('true');
		expect(sidebar.getAttribute('data-state')).toBe('expanded');

		cleanup();
	});

	it('reopens automatically when leaving mobile mode while closed (mobileBreakpoint <= 0 forces desktop)', async () => {
		const { host, cleanup } = mount(
			<RuiSidebarProvider
				sidebar={
					<RuiSidebar
						id="primary-sidebar"
						collapsible="off"
						mobileBreakpoint={10_000}
						mobileDefaultOpen={true}
						label="Primary"
					>
						<span>Navigation</span>
					</RuiSidebar>
				}
			>
				<RuiSidebarInset id="main">
					<p>Content</p>
				</RuiSidebarInset>
			</RuiSidebarProvider>,
		);
		await settled();

		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		expect(sidebar.getAttribute('data-mobile')).toBe('true');
		sidebar.setOpen(false);
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		sidebar.mobileBreakpoint = 0;
		await settled();

		expect(sidebar.getAttribute('data-mobile')).toBe('false');
		expect(sidebar.getAttribute('data-state')).toBe('expanded');
		expect(sidebar.isMobile).toBe(false);

		cleanup();
	});

	it('preserves closed state when leaving mobile in icon mode', async () => {
		const { sidebar, cleanup } = mountMobileSidebar({ collapsible: 'icon', open: true });
		await settled();

		sidebar.setOpen(false);
		await settled();
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		sidebar.mobileBreakpoint = 0;
		await settled();

		expect(sidebar.getAttribute('data-mobile')).toBe('false');
		expect(sidebar.getAttribute('data-state')).toBe('collapsed');

		cleanup();
	});
});

describe('RuiSidebar matchActive', () => {
	it('marks the link matching the current pathname as active', async () => {
		const originalPath = window.location.pathname;
		history.replaceState(null, '', '/docs/overview');

		const { host, cleanup } = mount(
			<RuiSidebar id="nav" matchActive label="Docs">
				<RuiSidebarContent>
					<RuiSidebarMenu aria-label="Docs links">
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/overview">
								Overview
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/installation">
								Installation
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
					</RuiSidebarMenu>
				</RuiSidebarContent>
			</RuiSidebar>,
		);

		await settled();
		await tick();

		const active = host.querySelector('a.rui-sidebar__menu-button--active');
		expect(active?.getAttribute('href')).toBe('/docs/overview');
		expect(active?.getAttribute('aria-current')).toBe('page');

		history.replaceState(null, '', originalPath);
		cleanup();
	});

	it('keeps the active link after a post-connect re-render', async () => {
		const originalPath = window.location.pathname;
		history.replaceState(null, '', '/docs/overview');
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => undefined);

		const { host, cleanup } = mount(
			<RuiSidebar id="nav" matchActive scrollActiveOnMount label="Docs">
				<RuiSidebarContent>
					<RuiSidebarMenu aria-label="Docs links">
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/overview">
								Overview
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/installation">
								Installation
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
					</RuiSidebarMenu>
				</RuiSidebarContent>
			</RuiSidebar>,
		);

		await settled();
		await tick();

		const sidebar = host.querySelector('rui-sidebar') as HTMLElement & { requestUpdate: () => void };
		sidebar.requestUpdate();
		await settled();
		await tick();
		await new Promise<void>((resolve) => setTimeout(resolve, 0));

		const active = host.querySelector('a.rui-sidebar__menu-button--active');
		expect(active?.getAttribute('href')).toBe('/docs/overview');
		expect(active?.getAttribute('aria-current')).toBe('page');
		expect(scrollIntoView).toHaveBeenCalledTimes(1);

		history.replaceState(null, '', originalPath);
		cleanup();
	});

	it('re-syncs active links after every update cycle', async () => {
		const originalPath = window.location.pathname;
		history.replaceState(null, '', '/docs/overview');
		const renderNav = (label: string, links: readonly string[]) => (
			<RuiSidebar id="nav" matchActive label={label}>
				<RuiSidebarContent>
					<RuiSidebarMenu aria-label="Docs links">
						{links.map((href) => (
							<RuiSidebarMenuItem>
								<RuiSidebarMenuButton as="a" href={href}>
									{href}
								</RuiSidebarMenuButton>
							</RuiSidebarMenuItem>
						))}
					</RuiSidebarMenu>
				</RuiSidebarContent>
			</RuiSidebar>
		);
		const host = document.createElement('div');
		document.body.appendChild(host);
		const root = createRoot(host);
		root.render(renderNav('Docs', ['/docs/overview']));
		await settled();

		history.replaceState(null, '', '/docs/installation');
		root.render(renderNav('Guides', ['/docs/overview', '/docs/installation']));
		await settled();

		const active = host.querySelector('a.rui-sidebar__menu-button--active');
		expect(active?.getAttribute('href')).toBe('/docs/installation');
		expect(active?.getAttribute('aria-current')).toBe('page');
		expect(host.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

		history.replaceState(null, '', originalPath);
		root.unmount();
		host.remove();
	});

	it('re-syncs active links after eco:page-load', async () => {
		const originalPath = window.location.pathname;
		history.replaceState(null, '', '/docs/overview');

		const { host, cleanup } = mount(
			<RuiSidebar id="nav" matchActive navigationEvents="eco:page-load" label="Docs">
				<RuiSidebarContent>
					<RuiSidebarMenu aria-label="Docs links">
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/overview">
								Overview
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/installation">
								Installation
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
					</RuiSidebarMenu>
				</RuiSidebarContent>
			</RuiSidebar>,
		);

		await settled();
		await tick();

		history.replaceState(null, '', '/docs/installation');
		document.dispatchEvent(new Event('eco:page-load'));
		await settled();
		await tick();

		const active = host.querySelector('a.rui-sidebar__menu-button--active');
		expect(active?.getAttribute('href')).toBe('/docs/installation');

		history.replaceState(null, '', originalPath);
		cleanup();
	});

	it('stops listening for navigation when matchActive turns off and again when it turns on', async () => {
		const originalPath = window.location.pathname;
		history.replaceState(null, '', '/docs/overview');
		const { host, cleanup } = mount(
			<RuiSidebar id="nav" matchActive navigationEvents="eco:page-load" label="Docs">
				<RuiSidebarContent>
					<RuiSidebarMenu aria-label="Docs links">
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/overview">
								Overview
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
						<RuiSidebarMenuItem>
							<RuiSidebarMenuButton as="a" href="/docs/installation">
								Installation
							</RuiSidebarMenuButton>
						</RuiSidebarMenuItem>
					</RuiSidebarMenu>
				</RuiSidebarContent>
			</RuiSidebar>,
		);
		await settled();
		await tick();
		const sidebar = host.querySelector('rui-sidebar') as HTMLElement & { matchActive: boolean };
		const activeHref = () => host.querySelector('a.rui-sidebar__menu-button--active')?.getAttribute('href');

		sidebar.matchActive = false;
		await settled();
		history.replaceState(null, '', '/docs/installation');
		document.dispatchEvent(new Event('eco:page-load'));
		window.dispatchEvent(new PopStateEvent('popstate'));
		await settled();
		expect(activeHref()).not.toBe('/docs/installation');

		sidebar.matchActive = true;
		await settled();
		history.replaceState(null, '', '/docs/overview');
		document.dispatchEvent(new Event('eco:page-load'));
		await settled();
		expect(activeHref()).toBe('/docs/overview');

		history.replaceState(null, '', originalPath);
		cleanup();
	});
});

describe('RuiSidebar resize drag events', () => {
	async function mountResizable(collapsible: 'off' | 'icon' | 'full') {
		const { host, cleanup } = mount(
			<RuiSidebar
				id="primary-sidebar"
				collapsible={collapsible}
				defaultWidth={220}
				resizable
				mobileBreakpoint={0}
				label="Primary"
			>
				<span>content</span>
			</RuiSidebar>,
		);
		await settled();
		const sidebar = host.querySelector('rui-sidebar') as SidebarEl;
		const handle = host.querySelector('[data-ref="handle"]') as HTMLElement;
		const log: Array<{ type: string; detail: unknown }> = [];
		for (const type of ['rui-drag-start', 'rui-sidebar-resize', 'rui-drag-end']) {
			sidebar.addEventListener(type, (event) => log.push({ type, detail: (event as CustomEvent).detail }));
		}
		const pointer = (target: EventTarget, type: string, x: number) =>
			target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 5, button: 0, clientX: x }));
		const start = Number.parseFloat(paneWidthVar(host));
		return { host, sidebar, handle, log, pointer, start, cleanup };
	}

	it('fires rui-drag-start with the width before the drag, before the first resize, and rui-drag-end once on release', async () => {
		const { handle, log, pointer, start, cleanup } = await mountResizable('off');

		pointer(handle, 'pointerdown', 100);
		pointer(document, 'pointermove', 140);
		pointer(document, 'pointermove', 160);
		pointer(document, 'pointerup', 160);
		pointer(document, 'pointerup', 160);

		expect(log.map(({ type }) => type)).toEqual([
			'rui-drag-start',
			'rui-sidebar-resize',
			'rui-sidebar-resize',
			'rui-drag-end',
		]);
		expect(log[0].detail).toEqual({ pointerId: 5, value: start });
		expect(log[3].detail).toEqual({ pointerId: 5, reason: 'release', before: start, value: start + 60 });
		cleanup();
	});

	it('reports a cancel and keeps the dragged width', async () => {
		const { host, handle, log, pointer, start, cleanup } = await mountResizable('off');

		pointer(handle, 'pointerdown', 100);
		pointer(document, 'pointermove', 140);
		pointer(document, 'pointercancel', 140);

		expect(log.filter(({ type }) => type === 'rui-drag-end')).toHaveLength(1);
		expect(log.at(-1)).toEqual({
			type: 'rui-drag-end',
			detail: { pointerId: 5, reason: 'cancel', before: start, value: start + 40 },
		});
		expect(paneWidthVar(host)).toBe(`${start + 40}px`);
		cleanup();
	});

	it('reports destroy when the host disconnects mid-drag', async () => {
		const { sidebar, handle, log, pointer, start, cleanup } = await mountResizable('off');

		pointer(handle, 'pointerdown', 100);
		log.length = 0;
		sidebar.remove();

		expect(log.map(({ type }) => type)).toEqual(['rui-drag-end']);
		expect(log[0].detail).toMatchObject({ reason: 'destroy', before: start });
		cleanup();
	});

	it.each(['icon', 'full'] as const)('resizes by pointer and key while open with collapsible=%s', async (mode) => {
		const { host, handle, log, pointer, start, cleanup } = await mountResizable(mode);
		expect(handle.hidden).toBe(false);

		pointer(handle, 'pointerdown', 100);
		pointer(document, 'pointermove', 140);
		pointer(document, 'pointerup', 140);
		expect(log.map(({ type }) => type)).toEqual(['rui-drag-start', 'rui-sidebar-resize', 'rui-drag-end']);
		expect(paneWidthVar(host)).toBe(`${start + 40}px`);

		handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
		expect(paneWidthVar(host)).toBe(`${start + 32}px`);
		cleanup();
	});

	it('starts at defaultWidth', async () => {
		const { start, cleanup } = await mountResizable('off');
		expect(start).toBe(220);
		cleanup();
	});

	it('hides the handle while collapsed and opens again at the resized width', async () => {
		const { host, sidebar, handle, cleanup } = await mountResizable('icon');
		handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));

		sidebar.setOpen(false);
		expect(handle.hidden).toBe(true);
		expect(paneWidthVar(host)).toBe('48px');

		sidebar.setOpen(true);
		expect(handle.hidden).toBe(false);
		expect(paneWidthVar(host)).toBe('480px');
		cleanup();
	});

	it('stops resizing when the pane collapses during a drag', async () => {
		const { host, sidebar, handle, log, pointer, start, cleanup } = await mountResizable('icon');

		pointer(handle, 'pointerdown', 100);
		pointer(document, 'pointermove', 140);
		sidebar.setOpen(false);
		pointer(document, 'pointermove', 200);
		pointer(document, 'pointerup', 200);

		expect(paneWidthVar(host)).toBe('48px');
		expect(log.at(-1)?.detail).toMatchObject({ before: start, value: start + 40 });
		cleanup();
	});
});
