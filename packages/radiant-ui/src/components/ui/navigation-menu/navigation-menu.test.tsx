import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	RuiNavigationMenu,
	RuiNavigationMenuBar,
	RuiNavigationMenuLink,
	RuiNavigationMenuPanel,
	RuiNavigationMenuPanels,
	RuiNavigationMenuTrigger,
} from './index';
import './navigation-menu.css';

const cleanups: Array<() => void> = [];

afterEach(() => {
	vi.useRealTimers();
	for (const cleanup of cleanups.splice(0)) cleanup();
});

type MountOptions = { first?: string; openOnHover?: boolean; hoverDelay?: number; closeDelay?: number };

async function mountMenu({ first = 'products', ...props }: MountOptions = {}) {
	const container = document.createElement('div');
	document.body.append(container);
	const root = createRoot(container);
	cleanups.push(() => {
		root.unmount();
		container.remove();
	});
	root.render(
		<>
			<RuiNavigationMenu label="Main" {...props}>
				<RuiNavigationMenuBar>
					<RuiNavigationMenuTrigger value={first}>Products</RuiNavigationMenuTrigger>
					<RuiNavigationMenuTrigger value="team">Team</RuiNavigationMenuTrigger>
					<RuiNavigationMenuLink href="#pricing">Pricing</RuiNavigationMenuLink>
				</RuiNavigationMenuBar>
				<RuiNavigationMenuPanels>
					<RuiNavigationMenuPanel value={first}>
						<a href="#analytics">Analytics</a>
						<a href="#security">Security</a>
					</RuiNavigationMenuPanel>
					<RuiNavigationMenuPanel value="team">
						<a href="#design">Design</a>
					</RuiNavigationMenuPanel>
				</RuiNavigationMenuPanels>
			</RuiNavigationMenu>
			<button id="outside" style="position: fixed; right: 0; bottom: 0">
				Outside
			</button>
		</>,
	);
	const menu = container.querySelector('rui-navigation-menu') as HTMLElement;
	const [products, team] = menu.querySelectorAll<HTMLElement>('[data-navigation-trigger]') as unknown as [
		HTMLElement,
		HTMLElement,
	];
	const [productsPanel, teamPanel] = menu.querySelectorAll<HTMLElement>('[data-navigation-panel]') as unknown as [
		HTMLElement,
		HTMLElement,
	];
	await vi.waitFor(() => expect(productsPanel.hidden).toBe(true));
	const openPanels = () => [productsPanel, teamPanel].filter((panel) => !panel.hidden);
	const outside = container.querySelector('#outside') as HTMLElement;
	return { menu, products, team, productsPanel, teamPanel, openPanels, outside };
}

function pointer(target: HTMLElement, type: 'pointerenter' | 'pointerleave', init: PointerEventInit = {}) {
	target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', ...init }));
}

describe('RuiNavigationMenu values and semantics', () => {
	it.each(['say "hi"', "it's", 'a\\b', ']'])('opens and closes a panel whose value is %s', async (value) => {
		const { products, productsPanel } = await mountMenu({ first: value });

		await userEvent.click(products);
		expect(productsPanel.hidden).toBe(false);
		expect(products.getAttribute('aria-controls')).toBe(productsPanel.id);

		await userEvent.click(products);
		expect(productsPanel.hidden).toBe(true);
	});

	it('describes the panel as an expandable region, not a menu', async () => {
		const { products, productsPanel } = await mountMenu();

		expect(products.hasAttribute('aria-haspopup')).toBe(false);
		expect(products.getAttribute('aria-expanded')).toBe('false');
		await userEvent.click(products);
		expect(products.hasAttribute('aria-haspopup')).toBe(false);
		expect(products.getAttribute('aria-expanded')).toBe('true');
		expect(productsPanel.getAttribute('role')).toBe('region');
		expect(productsPanel.getAttribute('aria-labelledby')).toBe(products.id);
	});
});

describe('RuiNavigationMenu dismissal and focus', () => {
	it('returns focus to the trigger on Escape', async () => {
		const { products, productsPanel, openPanels } = await mountMenu();
		await userEvent.click(products);
		await vi.waitFor(() => expect(document.activeElement).toBe(productsPanel.querySelector('a')));

		await userEvent.keyboard('{Escape}');
		expect(openPanels()).toEqual([]);
		expect(document.activeElement).toBe(products);
	});

	it('closes on a press outside and leaves focus there', async () => {
		const { products, outside, openPanels } = await mountMenu();
		await userEvent.click(products);

		await userEvent.click(outside);
		expect(openPanels()).toEqual([]);
		expect(document.activeElement).not.toBe(products);
	});

	it('is one tab stop, and arrows follow an open panel along the bar', async () => {
		const { menu, products, team, teamPanel, openPanels } = await mountMenu();
		const items = Array.from(menu.querySelectorAll<HTMLElement>('[data-navigation-item]'));
		expect(items.filter((item) => item.tabIndex === 0)).toEqual([products]);

		await userEvent.click(products);
		products.focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(openPanels()).toEqual([teamPanel]);

		team.focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(openPanels()).toEqual([]);
	});
});

describe('RuiNavigationMenu on hover', () => {
	it('stays closed on hover by default', async () => {
		const { products, openPanels } = await mountMenu();
		vi.useFakeTimers();

		pointer(products, 'pointerenter');
		vi.advanceTimersByTime(1000);
		expect(openPanels()).toEqual([]);
	});

	it('opens after the delay, switches at once, and closes after leaving', async () => {
		const { products, team, productsPanel, teamPanel, openPanels, outside } = await mountMenu({
			openOnHover: true,
			hoverDelay: 200,
			closeDelay: 150,
		});
		vi.useFakeTimers();

		pointer(products, 'pointerenter');
		vi.advanceTimersByTime(199);
		expect(openPanels()).toEqual([]);
		vi.advanceTimersByTime(1);
		expect(openPanels()).toEqual([productsPanel]);

		pointer(team, 'pointerenter');
		expect(openPanels()).toEqual([teamPanel]);

		pointer(team, 'pointerleave', { relatedTarget: outside });
		vi.advanceTimersByTime(149);
		expect(openPanels()).toEqual([teamPanel]);
		vi.advanceTimersByTime(1);
		expect(openPanels()).toEqual([]);
	});

	it('stays open while the pointer crosses the gap to the panel', async () => {
		const { products, productsPanel, openPanels, outside } = await mountMenu({ openOnHover: true, hoverDelay: 0 });
		vi.useFakeTimers();
		pointer(products, 'pointerenter');

		pointer(products, 'pointerleave', { relatedTarget: outside });
		vi.advanceTimersByTime(100);
		pointer(productsPanel, 'pointerenter');
		vi.advanceTimersByTime(1000);
		expect(openPanels()).toEqual([productsPanel]);
	});

	it('ignores touch, and a pending open once the menu leaves the page', async () => {
		const { menu, products, openPanels } = await mountMenu({ openOnHover: true, hoverDelay: 200 });
		vi.useFakeTimers();

		pointer(products, 'pointerenter', { pointerType: 'touch' });
		vi.advanceTimersByTime(1000);
		expect(openPanels()).toEqual([]);

		pointer(products, 'pointerenter');
		menu.remove();
		vi.advanceTimersByTime(1000);
		expect(openPanels()).toEqual([]);
	});
});
