import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import '../../../styles/styles.css';
import '../../../styles/themes/default.css';
import { animationsFinished } from '../../../controllers/exit-transition.fixture';
import { describeHit, isReachable, settled } from '../dialog/dialog-composition.harness';
import { RuiDialog } from '../dialog';
import { RuiDrawer } from '../drawer';
import { RuiMenuButton } from '../menu-button';
import { RuiSelect } from '../select';
import { RuiSidebar } from '../sidebar';
import { RuiToaster, toast } from '../toast';
import { toastState } from '../toast/toast-state';
import { RuiTooltip } from '../tooltip';

type ModalProps = { id: string; topLayer?: boolean; children?: JsxRenderable };

type ModalKind = {
	name: string;
	view: (props: ModalProps) => JsxRenderable;
	setOpen: (host: HTMLElement, open: boolean) => void;
};

const setOpenProp = (host: HTMLElement, open: boolean) => {
	(host as HTMLElement & { open: boolean }).open = open;
};

const dialog: ModalKind = {
	name: 'rui-dialog',
	view: (props) => <RuiDialog {...props} label={props.id} />,
	setOpen: setOpenProp,
};

const kinds: ModalKind[] = [
	dialog,
	{ name: 'rui-drawer', view: (props) => <RuiDrawer {...props} label={props.id} />, setOpen: setOpenProp },
	{
		name: 'mobile rui-sidebar',
		view: (props) => <RuiSidebar {...props} label={props.id} collapsible="full" mobileBreakpoint={100_000} />,
		setOpen: (host, open) => (host as HTMLElement & { setOpen: (next: boolean) => void }).setOpen(open),
	},
];

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const rootOf = (id: string) => byId(id).querySelector('[data-ref="root"]') as HTMLElement;
const inTopLayer = (id: string) => [byId(id), rootOf(id)].some((element) => element.matches(':popover-open'));
const toaster = () => document.querySelector('rui-toaster') as HTMLElement;
const sizeOf = (element: Element) => {
	const { x, y, width, height } = element.getBoundingClientRect();
	return [x, y, width, height];
};

/** Lets a pointer hit what is painted on top, which it otherwise passes through where a modal below is inert. */
function giveBackPointer(): void {
	for (const element of document.querySelectorAll<HTMLElement>('[inert]')) {
		element.inert = false;
	}
}

/** A card that confines and clips what is `fixed` inside it. */
function card(children: JsxRenderable): JsxRenderable {
	return (
		<div data-card style="transform: translateX(20px); overflow: hidden; width: 200px; height: 100px">
			{children}
		</div>
	);
}

async function mount(view: JsxRenderable): Promise<void> {
	createRoot(document.body.appendChild(document.createElement('div'))).render(view);
	await expect
		.poll(() =>
			[...document.querySelectorAll('rui-sidebar > [data-ref="root"]')].every((root) =>
				root.hasAttribute('data-motion'),
			),
		)
		.toBe(true);
	await settled();
}

async function open(kind: ModalKind, id: string): Promise<void> {
	kind.setOpen(byId(id), true);
	await settled();
	await animationsFinished(rootOf(id), { subtree: true });
}

async function showToast(): Promise<HTMLElement> {
	toast('Saved', { duration: 100_000, closeButton: true });
	await expect.poll(() => document.querySelector('rui-toast button')).not.toBeNull();
	await settled();
	await animationsFinished(document.querySelector('rui-toast')!);
	return document.querySelector('rui-toast button') as HTMLElement;
}

afterEach(() => {
	toastState.dismiss();
	document.body.innerHTML = '';
});

describe.each(kinds)('$name with topLayer', (kind) => {
	it('covers the viewport from inside a card that would confine it', async () => {
		await mount(card(kind.view({ id: 'modal', topLayer: true, children: <button id="in">In</button> })));
		await open(kind, 'modal');

		expect(sizeOf(rootOf('modal'))).toEqual([0, 0, document.documentElement.clientWidth, innerHeight]);
		expect(sizeOf(byId('modal').querySelector('[data-ref="backdrop"], [data-ref="scrim"]')!)).toEqual(
			sizeOf(rootOf('modal')),
		);
		expect(isReachable(byId('in')), describeHit(byId('in'))).toBe(true);
		expect(document.activeElement).toBe(byId('in'));
	});

	it('looks the same as without it', async () => {
		await mount(
			<>
				{kind.view({ id: 'plain', children: <button>In</button> })}
				{kind.view({ id: 'raised', topLayer: true, children: <button>In</button> })}
			</>,
		);
		const looks: Record<string, string>[] = [];
		for (const id of ['plain', 'raised']) {
			await open(kind, id);
			const root = rootOf(id);
			looks.push(
				Object.fromEntries(
					[...getComputedStyle(root)].map((name) => [name, getComputedStyle(root).getPropertyValue(name)]),
				),
			);
			kind.setOpen(byId(id), false);
			await animationsFinished(root, { subtree: true });
			await settled();
		}
		expect(inTopLayer('raised')).toBe(false);
		expect({ ...looks[1], overlay: looks[0].overlay }).toEqual(looks[0]);
	});

	it('stays in the top layer until its exit has played, and enters it again', async () => {
		await mount(card(kind.view({ id: 'modal', topLayer: true, children: <button>In</button> })));
		await open(kind, 'modal');

		kind.setOpen(byId('modal'), false);
		await settled();
		expect(rootOf('modal').getAnimations({ subtree: true }).length).toBeGreaterThan(0);
		expect(sizeOf(rootOf('modal'))).toEqual([0, 0, document.documentElement.clientWidth, innerHeight]);

		await animationsFinished(rootOf('modal'), { subtree: true });
		await settled();
		expect(document.querySelector('[popover]')).toBeNull();

		await open(kind, 'modal');
		expect(inTopLayer('modal')).toBe(true);
	});

	it('stays when it opens again during its exit', async () => {
		await mount(kind.view({ id: 'modal', topLayer: true, children: <button>In</button> }));
		await open(kind, 'modal');
		kind.setOpen(byId('modal'), false);
		await settled();
		await open(kind, 'modal');
		await settled();

		expect(inTopLayer('modal')).toBe(true);
	});

	it('plays its enter transition', async () => {
		await mount(kind.view({ id: 'modal', topLayer: true, children: <button>In</button> }));
		kind.setOpen(byId('modal'), true);
		await settled();

		expect(rootOf('modal').getAnimations({ subtree: true }).length).toBeGreaterThan(0);
	});

	it('leaves toasts visible and pressable, whichever came first', async () => {
		await mount(
			<>
				<RuiToaster />
				{kind.view({ id: 'modal', topLayer: true, children: <button>In</button> })}
			</>,
		);
		const early = await showToast();
		const before = sizeOf(toaster());
		await open(kind, 'modal');
		expect(isReachable(early), describeHit(early)).toBe(true);
		expect(sizeOf(toaster())).toEqual(before);

		await userEvent.click(early);
		await expect.poll(() => document.querySelector('rui-toast')).toBeNull();
		const late = await showToast();
		expect(isReachable(late), describeHit(late)).toBe(true);
	});

	it.each([false, true])('is painted below a modal opened over it with topLayer=%s', async (topLayer) => {
		await mount(
			<>
				{dialog.view({ id: 'over', topLayer, children: <button id="over-button">Over</button> })}
				{kind.view({ id: 'modal', topLayer: true, children: <button>In</button> })}
			</>,
		);
		await open(kind, 'modal');
		await open(dialog, 'over');

		giveBackPointer();
		expect(isReachable(byId('over-button')), describeHit(byId('over-button'))).toBe(true);
	});

	it('lets a dialog opened inside it cover the viewport', async () => {
		await mount(
			kind.view({
				id: 'modal',
				topLayer: true,
				children: dialog.view({ id: 'inner', children: <button id="inner-button">Inner</button> }),
			}),
		);
		await open(kind, 'modal');
		await open(dialog, 'inner');

		expect(inTopLayer('inner')).toBe(false);
		expect(sizeOf(rootOf('inner'))).toEqual([0, 0, document.documentElement.clientWidth, innerHeight]);
		expect(isReachable(byId('inner-button')), describeHit(byId('inner-button'))).toBe(true);
	});

	it('is painted below a select, a menu and a tooltip opened inside it', async () => {
		await mount(
			kind.view({
				id: 'modal',
				topLayer: true,
				children: (
					<>
						<RuiSelect placeholder="Pet" options={[{ value: 'cat', label: 'Cat' }]} />
						<RuiMenuButton trigger="Actions" items={[{ value: 'copy', label: 'Copy' }]} />
						<RuiTooltip content="Save your changes">
							<button type="button">Save</button>
						</RuiTooltip>
					</>
				),
			}),
		);
		await open(kind, 'modal');
		for (const [trigger, popup] of [
			['rui-select [role="combobox"], rui-select button', '[role="option"]'],
			['rui-menu-button [data-ref="trigger"]', '[role="menuitem"]'],
		]) {
			await userEvent.click(byId('modal').querySelector<HTMLElement>(trigger)!);
			await settled();
			const item = byId('modal').querySelector(popup)!;
			expect(isReachable(item), describeHit(item)).toBe(true);
			await userEvent.keyboard('{Escape}');
			await settled();
		}
		await userEvent.hover(byId('modal').querySelector('rui-tooltip button')!);
		const tooltip = byId('modal').querySelector('[role="tooltip"]') as HTMLElement;
		await expect
			.poll(() => tooltip.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
			.toBe(true);
		tooltip.style.pointerEvents = 'auto';
		expect(isReachable(tooltip), describeHit(tooltip)).toBe(true);
	});
});

describe.each(kinds)('$name without topLayer', (kind) => {
	it('stays out of the top layer, and so does the toaster', async () => {
		await mount(
			<>
				<RuiToaster />
				{kind.view({ id: 'modal', children: <button>In</button> })}
			</>,
		);
		await open(kind, 'modal');

		expect(document.querySelector('[popover]')).toBeNull();
	});
});

it('takes the toaster out of the top layer once the last modal has left it', async () => {
	await mount(
		<>
			<RuiToaster />
			{dialog.view({ id: 'modal', topLayer: true, children: <button>In</button> })}
		</>,
	);
	await open(dialog, 'modal');
	expect(toaster().matches(':popover-open')).toBe(true);

	dialog.setOpen(byId('modal'), false);
	await animationsFinished(rootOf('modal'), { subtree: true });
	await settled();
	expect(document.querySelector('[popover]')).toBeNull();
});

it('leaves a dialog in place inside a modal that a lower one brought to the top layer', async () => {
	await mount(
		<>
			{dialog.view({ id: 'lower', topLayer: true })}
			{dialog.view({ id: 'over', children: dialog.view({ id: 'inner' }) })}
		</>,
	);
	for (const id of ['lower', 'over', 'inner']) {
		await open(dialog, id);
	}

	expect(['lower', 'over', 'inner'].map(inTopLayer)).toEqual([true, true, false]);
});

it('keeps the border of an inset mobile sidebar', async () => {
	const inset = (id: string, topLayer: boolean) => (
		<RuiSidebar id={id} open topLayer={topLayer} variant="inset" collapsible="full" mobileBreakpoint={100_000} />
	);
	await mount(
		<>
			{inset('plain', false)}
			{inset('raised', true)}
		</>,
	);

	expect(inTopLayer('raised')).toBe(true);
	expect(['plain', 'raised'].map((id) => getComputedStyle(rootOf(id)).borderTopWidth)).toEqual(['1px', '1px']);
});

it('leaves the top layer while the panel around it is inert, and enters it again after', async () => {
	await mount(<div id="panel">{dialog.view({ id: 'modal', topLayer: true })}</div>);
	await open(dialog, 'modal');
	rootOf('modal').animate({ outlineOffset: ['0px', '1px'] }, { duration: 1000, iterations: Infinity });

	byId('panel').inert = true;
	await settled();
	expect(inTopLayer('modal')).toBe(false);

	byId('panel').inert = false;
	await settled();
	expect(inTopLayer('modal')).toBe(true);
});

it.each(['open then close', 'close then open'])(
	'paints a plain dialog over the top-layer one it replaces until that has left (%s)',
	async (order) => {
		await mount(
			<>
				{dialog.view({
					id: 'next',
					children: (
						<div id="scroller" style="height: 50px; overflow: auto">
							<button id="next-button">Next</button>
							<div style="height: 500px" />
						</div>
					),
				})}
				{dialog.view({ id: 'modal', topLayer: true, children: <button>In</button> })}
			</>,
		);
		await open(dialog, 'modal');
		const steps = [() => dialog.setOpen(byId('next'), true), () => dialog.setOpen(byId('modal'), false)];
		for (const step of order === 'open then close' ? steps : steps.reverse()) {
			step();
		}
		await settled();
		expect(rootOf('modal').getAnimations().length).toBeGreaterThan(0);
		expect(['modal', 'next'].map(inTopLayer)).toEqual([true, true]);
		byId('scroller').scrollTop = 30;

		await animationsFinished(rootOf('modal'));
		await settled();
		expect(document.querySelector('[popover]')).toBeNull();
		expect(document.activeElement).toBe(byId('next-button'));
		expect(byId('scroller').scrollTop).toBe(30);
	},
);

it('paints a plain dialog over the exit of a top-layer one when its tab panel is shown during it', async () => {
	await mount(
		<>
			<div id="panel" hidden>
				{dialog.view({ id: 'next' })}
			</div>
			{dialog.view({ id: 'modal', topLayer: true })}
		</>,
	);
	byId('modal').style.setProperty('--dialog-exit-duration', '400ms');
	await open(dialog, 'modal');
	dialog.setOpen(byId('next'), true);
	await settled();
	dialog.setOpen(byId('modal'), false);
	await settled();
	byId('panel').hidden = false;
	await settled();

	expect(rootOf('modal').getAnimations().length).toBeGreaterThan(0);
	expect(['modal', 'next'].map(inTopLayer)).toEqual([true, true]);
});

it('leaves a plain dialog in place while a top-layer one opened over it exits', async () => {
	await mount(
		<>
			{dialog.view({ id: 'plain' })}
			{dialog.view({ id: 'modal', topLayer: true })}
		</>,
	);
	await open(dialog, 'plain');
	await open(dialog, 'modal');
	dialog.setOpen(byId('modal'), false);
	await settled();

	expect(inTopLayer('modal')).toBe(true);
	expect(inTopLayer('plain')).toBe(false);
});

it('leaves a toaster bound to a container where it is', async () => {
	await mount(
		<>
			<div id="stage">
				<RuiToaster container="#stage" />
			</div>
			{dialog.view({ id: 'modal', topLayer: true, children: <button>In</button> })}
		</>,
	);
	await open(dialog, 'modal');

	expect(toaster().matches(':popover-open')).toBe(false);
});

it.each([
	{ name: 'rui-dialog', view: <RuiDialog id="modal" open topLayer label="Modal" /> },
	{ name: 'rui-drawer', view: <RuiDrawer id="modal" open topLayer label="Modal" /> },
	{
		name: 'mobile rui-sidebar',
		view: <RuiSidebar id="modal" open topLayer collapsible="full" mobileBreakpoint={100_000} label="Modal" />,
	},
])('$name enters the top layer again after it moves in the page while open', async ({ view }) => {
	await mount(
		<>
			{view}
			<div id="target"></div>
		</>,
	);
	expect(inTopLayer('modal')).toBe(true);
	byId('target').append(byId('modal'));
	await settled();

	expect(inTopLayer('modal')).toBe(true);
});
