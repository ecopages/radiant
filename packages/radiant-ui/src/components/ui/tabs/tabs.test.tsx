import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot } from '@ecopages/jsx';
import { RuiTab, RuiTabList, RuiTabPanel, RuiTabPanels, RuiTabs } from './index';

function settled(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('RuiTabs child observation', () => {
	const tab = (value: string) => {
		const element = document.createElement('button');
		element.setAttribute('role', 'tab');
		element.dataset.tabValue = value;
		return element;
	};
	const panel = (value: string) => {
		const element = document.createElement('div');
		element.setAttribute('role', 'tabpanel');
		element.dataset.tabValue = value;
		return element;
	};

	it('syncs tabs and panels that arrive later, and stops after removal', async () => {
		const host = document.createElement('rui-tabs') as RuiTabs;
		const list = document.createElement('div');
		list.setAttribute('role', 'tablist');
		list.append(tab('a'));
		host.append(list, panel('a'));
		document.body.append(host);
		await settled();

		const late = tab('b');
		const latePanel = panel('b');
		list.append(late);
		host.append(latePanel);
		await settled();
		expect(late.getAttribute('aria-selected')).toBe('false');
		expect(latePanel.hidden).toBe(true);

		host.remove();
		const afterRemoval = tab('c');
		list.append(afterRemoval);
		await settled();
		expect(afterRemoval.hasAttribute('aria-selected')).toBe(false);
	});
});

describe('RuiTabs in a right-to-left layout', () => {
	it('moves focus to the next tab on ArrowLeft', async () => {
		const wrapper = document.createElement('div');
		wrapper.dir = 'rtl';
		const host = document.createElement('rui-tabs') as RuiTabs;
		const list = document.createElement('div');
		list.setAttribute('role', 'tablist');
		const tabs = ['One', 'Two', 'Three'].map((label) => {
			const element = document.createElement('button');
			element.setAttribute('role', 'tab');
			element.dataset.tabValue = label.toLowerCase();
			element.textContent = label;
			return element;
		});
		list.append(...tabs);
		host.append(list);
		wrapper.append(host);
		document.body.append(wrapper);
		await settled();
		tabs[0].focus();

		tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));

		expect(document.activeElement).toBe(tabs[1]);
	});
});

describe('RuiTabs inside the panel of other tabs', () => {
	const query = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
	const tab = (name: string) => query('[role="tab"]').find((element) => element.textContent === name) as HTMLElement;
	const selected = () => query('[role="tab"][aria-selected="true"]').map((element) => element.textContent);
	const shown = () =>
		query('[role="tabpanel"]')
			.filter((panel) => panel.checkVisibility())
			.map((panel) => panel.id);

	beforeEach(async () => {
		createRoot(document.body.appendChild(document.createElement('div'))).render(
			<RuiTabs value="a" label="Outer">
				<RuiTabPanels>
					<RuiTabPanel id="a">
						<RuiTabs value="x">
							<RuiTabList>
								<RuiTab id="x">X</RuiTab>
								<RuiTab id="y">Y</RuiTab>
							</RuiTabList>
							<RuiTabPanels>
								<RuiTabPanel id="x">X content</RuiTabPanel>
								<RuiTabPanel id="y">Y content</RuiTabPanel>
							</RuiTabPanels>
						</RuiTabs>
					</RuiTabPanel>
					<RuiTabPanel id="b">B content</RuiTabPanel>
				</RuiTabPanels>
				<RuiTabList>
					<RuiTab id="a">A</RuiTab>
					<RuiTab id="b">B</RuiTab>
				</RuiTabList>
			</RuiTabs>,
		);
		await settled();
	});

	it('changes only the inner tabs when an inner tab is pressed', async () => {
		const changes: unknown[] = [];
		const [outer, inner] = query('rui-tabs');
		outer.addEventListener('rui-change', (event) => changes.push([event.target, (event as CustomEvent).detail]));
		tab('Y').click();
		await settled();

		expect(changes).toEqual([[inner, { value: 'y' }]]);
		expect(selected()).toEqual(['Y', 'A']);
		expect(shown()).toEqual(['panel-a', 'panel-y']);
	});

	it('moves only through the inner tabs with the arrow keys', async () => {
		tab('X').focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(tab('Y'));
		await userEvent.keyboard('{ArrowRight}');
		await settled();

		expect(document.activeElement).toBe(tab('X'));
		expect(selected()).toEqual(['X', 'A']);
	});

	it('keeps the inner selection while the outer tab changes and comes back', async () => {
		tab('Y').click();
		tab('B').click();
		await settled();
		expect(shown()).toEqual(['panel-b']);
		tab('A').click();
		await settled();

		expect(shown()).toEqual(['panel-a', 'panel-y']);
	});

	it('gives its label to its own tab list', () => {
		expect(query('[role="tablist"]').map((list) => list.getAttribute('aria-label'))).toEqual([null, 'Outer']);
	});
});
