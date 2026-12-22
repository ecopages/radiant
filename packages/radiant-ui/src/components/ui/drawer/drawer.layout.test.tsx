import { afterEach, expect, it } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import '../../../styles/radiant-ui.css';
import '../dialog/dialog.css';
import './drawer.css';
import { animationsFinished } from '../../../controllers/exit-transition.fixture';
import { RuiDialog } from '../dialog';
import { RuiDrawer } from './index';

afterEach(() => {
	document.body.innerHTML = '';
});

it('lets the backdrop of a dialog inside it cover the whole viewport', async () => {
	createRoot(document.body.appendChild(document.createElement('div'))).render(
		<RuiDrawer open label="Outer">
			<RuiDialog open label="Inner">
				<button>Done</button>
			</RuiDialog>
		</RuiDrawer>,
	);
	const panel = document.querySelector('.rui-drawer__surface') as HTMLElement;
	await animationsFinished(panel);

	const box = document.querySelector('.rui-dialog')!.getBoundingClientRect();
	expect([box.width, box.height]).toEqual([document.documentElement.clientWidth, innerHeight]);
	expect(panel.offsetWidth).toBeLessThan(innerWidth);
});

it('paints the drawer opened last on top, whatever its place in the page', async () => {
	createRoot(document.body.appendChild(document.createElement('div'))).render(
		<>
			<RuiDrawer id="earlier" label="Earlier">
				<button>1</button>
			</RuiDrawer>
			<RuiDrawer id="later" label="Later">
				<button>2</button>
			</RuiDrawer>
		</>,
	);
	for (const id of ['later', 'earlier']) {
		const drawer = document.getElementById(id) as HTMLElement & { open: boolean };
		drawer.open = true;
		await expect.poll(() => drawer.contains(document.activeElement)).toBe(true);
	}

	const layer = (id: string) => Number(getComputedStyle(document.querySelector(`#${id} .rui-drawer`)!).zIndex);
	const toastLayer = Number(getComputedStyle(document.documentElement).getPropertyValue('--z-toast'));
	expect(layer('earlier')).toBeGreaterThan(layer('later'));
	expect(layer('earlier')).toBeLessThan(toastLayer);
});

it('keeps its own side styles inside a drawer from another side', async () => {
	createRoot(document.body.appendChild(document.createElement('div'))).render(
		<RuiDrawer open side="bottom" label="Outer">
			<RuiDrawer open id="inner" side="right" label="Inner">
				<button>In</button>
			</RuiDrawer>
		</RuiDrawer>,
	);
	const panel = document.querySelector('#inner .rui-drawer__surface') as HTMLElement;
	await animationsFinished(document.body, { subtree: true });

	expect(panel.offsetHeight).toBe(innerHeight);
	expect(panel.offsetWidth).toBeLessThan(document.documentElement.clientWidth);
});

it('moves focus out of a nested drawer that comes first, while it is still sliding away', async () => {
	createRoot(document.body.appendChild(document.createElement('div'))).render(
		<RuiDrawer open id="outer" label="Outer">
			<RuiDrawer open id="inner" label="Inner">
				<button id="in">In</button>
			</RuiDrawer>
			<button id="out">Out</button>
		</RuiDrawer>,
	);
	await expect.poll(() => document.activeElement?.id).toBe('in');
	await animationsFinished(document.body, { subtree: true });
	const inner = document.getElementById('inner') as HTMLElement & { open: boolean };
	inner.open = false;

	await expect.poll(() => document.activeElement?.id).toBe('out');
	expect(document.getElementById('in')?.checkVisibility({ visibilityProperty: true })).toBe(true);
});
