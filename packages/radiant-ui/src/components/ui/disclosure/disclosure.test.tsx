import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RuiDisclosure, RuiDisclosureGroup, type RuiDisclosureElement, type RuiDisclosureToggleDetail } from './index';

const cleanups: Array<() => void> = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

function mount(content: JsxRenderable): HTMLElement {
	const container = document.createElement('div');
	document.body.append(container);
	const root = createRoot(container);
	cleanups.push(() => {
		root.unmount();
		container.remove();
	});
	root.render(content);
	return container;
}

const triggerOf = (disclosure: Element) => disclosure.querySelector<HTMLElement>('[data-disclosure-trigger]')!;
const panelOf = (disclosure: Element) => disclosure.querySelector<HTMLElement>('[data-disclosure-panel]')!;

describe('RuiDisclosure', () => {
	it('links its trigger to its panel, with an id of its own', async () => {
		const container = mount(
			<>
				<RuiDisclosure trigger="One">First</RuiDisclosure>
				<RuiDisclosure trigger="Two">Second</RuiDisclosure>
			</>,
		);
		const [one, two] = container.querySelectorAll('rui-disclosure') as unknown as [Element, Element];
		await vi.waitFor(() => expect(panelOf(two).id).not.toBe(''));

		expect(triggerOf(one).getAttribute('aria-controls')).toBe(panelOf(one).id);
		expect(triggerOf(two).getAttribute('aria-controls')).toBe(panelOf(two).id);
		expect(panelOf(one).id).not.toBe(panelOf(two).id);
	});

	it('reports each toggle by the user, and none set from code', async () => {
		const container = mount(
			<RuiDisclosure trigger="Shipping" value="shipping">
				Two days
			</RuiDisclosure>,
		);
		const disclosure = container.querySelector('rui-disclosure') as RuiDisclosureElement;
		await vi.waitFor(() => expect(panelOf(disclosure).hidden).toBe(true));
		const details: RuiDisclosureToggleDetail[] = [];
		container.addEventListener('rui-disclosure-toggle', (event) => details.push((event as CustomEvent).detail));

		await userEvent.click(triggerOf(disclosure));
		await userEvent.click(triggerOf(disclosure));
		disclosure.open = true;
		await vi.waitFor(() => expect(panelOf(disclosure).hidden).toBe(false));

		expect(details).toEqual([
			{ value: 'shipping', open: true },
			{ value: 'shipping', open: false },
		]);
	});
});

describe('RuiDisclosureGroup', () => {
	it('passes a changed animated flag to its disclosures', async () => {
		const container = mount(
			<RuiDisclosureGroup>
				<RuiDisclosure trigger="One">First</RuiDisclosure>
			</RuiDisclosureGroup>,
		);
		const group = container.querySelector('rui-disclosure-group') as HTMLElement & { animated: boolean };
		const panel = panelOf(container.querySelector('rui-disclosure')!);
		await vi.waitFor(() => expect(panel.hidden).toBe(true));

		group.animated = true;
		await vi.waitFor(() => expect(panel.hidden).toBe(false));
		expect(panel.getAttribute('aria-hidden')).toBe('true');
	});
});
