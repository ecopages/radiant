import { afterEach, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import '../../../styles/radiant-ui.css';
import './tabs.css';
import { RuiTab, RuiTabList, RuiTabPanel, RuiTabPanels, RuiTabs, type RuiTabsVariant } from './index';

const PARTS = ['.rui-tabs__list', '[aria-selected="true"]', '[aria-selected="false"]', '.rui-tabs__panel'];
/** Follow the width of the place the tabs sit in, or a transition that may still run. */
const IGNORED = /size|width|height|origin|perspective|transition/;

function tabs(variant: RuiTabsVariant, id: string, inside?: JsxRenderable) {
	return (
		<RuiTabs variant={variant} value={`${id}-1`} id={id}>
			<RuiTabList aria-label={id}>
				<RuiTab id={`${id}-1`}>One</RuiTab>
				<RuiTab id={`${id}-2`}>Two</RuiTab>
			</RuiTabList>
			<RuiTabPanels>
				<RuiTabPanel id={`${id}-1`}>{inside ?? 'Content'}</RuiTabPanel>
			</RuiTabPanels>
		</RuiTabs>
	);
}

function styles(id: string): Record<string, string>[] {
	return PARTS.map((part) => {
		const computed = getComputedStyle(document.querySelector(`#${id} ${part}`) as HTMLElement);
		const names = Array.from(computed).filter((name) => !name.startsWith('--') && !IGNORED.test(name));
		return Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]));
	});
}

afterEach(() => {
	document.body.innerHTML = '';
});

it.each<[RuiTabsVariant, RuiTabsVariant]>([
	['ghost', 'boxed'],
	['boxed', 'ghost'],
])('styles %s tabs inside %s tabs as if they stood alone', async (inner, outer) => {
	const page = document.body.appendChild(document.createElement('div'));
	page.style.color = 'var(--on-background)';
	createRoot(page).render(
		<>
			{tabs(inner, 'alone')}
			{tabs(outer, 'outer', tabs(inner, 'nested'))}
		</>,
	);
	await expect.poll(() => document.querySelectorAll('[aria-selected="true"]').length).toBe(3);

	expect(styles('nested')).toEqual(styles('alone'));
});
