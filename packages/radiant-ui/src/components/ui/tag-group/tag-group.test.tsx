import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiTag, RuiTagGroup, RuiTagList } from './tag-group';
import { RuiTagGroup as RuiTagGroupElement } from './tag-group.script';
import { RuiField, RuiFieldDescription, RuiFieldElement } from '../field';
import { RuiLabel } from '../label';
import { DEFAULT_ANNOUNCER_GAP_MS } from '../../../controllers/announcer-controller';
void RuiTagGroupElement;
void RuiFieldElement;

function mount(element: JsxRenderable): { host: HTMLElement; cleanup: () => void } {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root = createRoot(host);
	root.render(element);
	return {
		host,
		cleanup: () => {
			root.unmount();
			host.remove();
		},
	};
}

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-tag-group');
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve, 0));
}

async function announced(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, DEFAULT_ANNOUNCER_GAP_MS + 20));
}

describe('RuiTagGroup', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('gives a tag that takes the place of another an id of its own', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		const view = (values: string[]) => (
			<RuiTagGroup label="Cities">
				<RuiTagList>
					{values.map((value) => (
						<RuiTag key={value} value={value}>
							{value}
						</RuiTag>
					))}
				</RuiTagList>
			</RuiTagGroup>
		);
		root.render(view(['Rome', 'Paris']));
		await settled();
		const paris = host.querySelectorAll('[data-tag]')[1]!;
		const parisId = paris.id;

		root.render(view(['Paris', 'Oslo']));
		await settled();
		(host.querySelector('rui-tag-group') as RuiTagGroupElement).resync();

		const [first, second] = host.querySelectorAll('[data-tag]');
		expect(first).toBe(paris);
		expect(first!.id).toBe(parisId);
		expect(second!.id).not.toBe('');
		expect(second!.id).not.toBe(parisId);
	});

	it('leaves authored tags in place until setItems takes over', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup
				tags={[
					{ value: 'ca', label: 'California' },
					{ value: 'tx', label: 'Texas' },
				]}
			/>,
		);
		await settled();

		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const authored = host.querySelector('[data-tag-list]:not([data-rui-managed-list])') as HTMLElement;
		expect(authored.hidden).toBe(false);
		expect(host.querySelector('[data-rui-managed-list]')).toBeNull();
		expect(host.querySelectorAll('[data-tag]')).toHaveLength(2);

		group.setItems([{ value: 'ny', label: 'New York' }]);
		await settled();

		expect(authored.hidden).toBe(true);
		const managed = host.querySelector('[data-rui-managed-list]') as HTMLElement;
		expect(managed).toBeTruthy();
		expect(managed.querySelector('[data-tag]')?.getAttribute('data-value')).toBe('ny');
		expect(managed.querySelectorAll('[data-tag]')).toHaveLength(1);
		cleanup();
	});

	it('describes a selected tag and keeps the description its author gave it', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup value="ca">
				<RuiTagList>
					<RuiTag value="ca">California</RuiTag>
					<RuiTag value="ny">New York</RuiTag>
					<RuiTag value="tx" aria={{ description: 'Lone Star State' }}>
						Texas
					</RuiTag>
				</RuiTagList>
			</RuiTagGroup>,
		);
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const described = () =>
			Array.from(host.querySelectorAll('[data-tag]'), (tag) => tag.getAttribute('aria-description'));
		expect(described()).toEqual(['Selected', null, 'Lone Star State']);

		group.value = ['tx'];
		await group.updateComplete;
		expect(described()).toEqual([null, null, 'Selected, Lone Star State']);

		group.value = [];
		await group.updateComplete;
		expect(described()).toEqual([null, null, 'Lone Star State']);
		expect(host.querySelector('[data-selected]')).toBeNull();
		cleanup();
	});

	it('reads Selected once on tags that server markup already marked selected, and recovers their authored text', async () => {
		document.body.innerHTML =
			'<rui-tag-group value="digest,alerts"><div data-tag-list>' +
			'<span data-tag data-value="digest" data-selected aria-description="Selected, Daily digest">Digest</span>' +
			'<span data-tag data-value="alerts" data-selected aria-description="Selected">Alerts</span>' +
			'</div></rui-tag-group>';
		await settled();
		const group = document.querySelector('rui-tag-group') as RuiTagGroupElement;
		const described = () =>
			Array.from(document.querySelectorAll('[data-tag]'), (tag) => tag.getAttribute('aria-description'));
		expect(described()).toEqual(['Selected, Daily digest', 'Selected']);

		group.value = [];
		await group.updateComplete;

		expect(described()).toEqual(['Daily digest', null]);
	});

	it('keeps the Selected prefix when a render rewrites or removes the authored description', async () => {
		const view = (description?: string) => (
			<RuiTagGroup value="tx">
				<RuiTagList>
					<RuiTag value="tx" aria={{ description }}>
						Texas
					</RuiTag>
				</RuiTagList>
			</RuiTagGroup>
		);
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		root.render(view('Lone Star State'));
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const tag = host.querySelector('[data-tag]')!;

		for (const [authored, described] of [
			['Second largest state', 'Selected, Second largest state'],
			[undefined, 'Selected'],
			['Lone Star State', 'Selected, Lone Star State'],
		] as const) {
			root.render(view(authored));
			await settled();
			expect(host.querySelector('[data-tag]')).toBe(tag);
			expect(tag.getAttribute('aria-description')).toBe(described);
		}

		group.value = [];
		await group.updateComplete;
		expect(tag.getAttribute('aria-description')).toBe('Lone Star State');
		root.unmount();
	});

	it('says Selected before the authored aria-describedby of a selected tag', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup value="tx">
				<RuiTagList>
					<RuiTag value="ca">California</RuiTag>
					<RuiTag value="tx" aria={{ describedby: 'hint' }}>
						Texas
					</RuiTag>
				</RuiTagList>
				<p id="hint">Lone Star State</p>
			</RuiTagGroup>,
		);
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const [ca, tx] = Array.from(host.querySelectorAll<HTMLElement>('[data-tag]'));
		await expect.element(tx!).toHaveAccessibleDescription('Selected Lone Star State');

		group.value = ['ca'];
		await group.updateComplete;
		await expect.element(tx!).toHaveAccessibleDescription('Lone Star State');
		expect(tx!.getAttribute('aria-describedby')).toBe('hint');
		expect(ca!.hasAttribute('aria-describedby')).toBe(false);

		group.value = ['tx'];
		await group.updateComplete;
		tx!.setAttribute('aria-describedby', 'hint');
		await settled();
		await expect.element(tx!).toHaveAccessibleDescription('Selected Lone Star State');

		tx!.removeAttribute('aria-describedby');
		await settled();
		expect(tx!.hasAttribute('aria-describedby')).toBe(false);
		await expect.element(tx!).toHaveAccessibleDescription('Selected');
		cleanup();
	});

	it('keeps authored ids that only start like the id of its Selected text', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup value="tx">
				<RuiTagList>
					<RuiTag value="tx" aria={{ describedby: 'rui-tag-selected-help' }}>
						Texas
					</RuiTag>
				</RuiTagList>
				<p id="rui-tag-selected-help">Lone Star State</p>
			</RuiTagGroup>,
		);
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const tag = host.querySelector<HTMLElement>('[data-tag]')!;
		await expect.element(tag).toHaveAccessibleDescription('Selected Lone Star State');

		group.value = [];
		await group.updateComplete;

		expect(tag.getAttribute('aria-describedby')).toBe('rui-tag-selected-help');
		cleanup();
	});

	it('describes its list as required while it is required, beside the descriptions already there', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup required label="States">
				<RuiTagList aria={{ describedby: 'hint' }}>
					<RuiTag value="ca">California</RuiTag>
				</RuiTagList>
				<p id="hint">Pick where you live.</p>
			</RuiTagGroup>,
		);
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const list = host.querySelector('[data-tag-list]') as HTMLElement;
		await expect.element(list).toHaveAccessibleDescription('Pick where you live. Required');

		group.required = false;
		await group.updateComplete;
		await expect.element(list).toHaveAccessibleDescription('Pick where you live.');
		expect(group.textContent).not.toContain('Required');

		group.required = true;
		await group.updateComplete;
		await expect.element(list).toHaveAccessibleDescription('Pick where you live. Required');

		group.setItems([{ value: 'ny', label: 'New York' }]);
		await settled();
		await expect
			.element(host.querySelector('[data-rui-managed-list]') as HTMLElement)
			.toHaveAccessibleDescription('Required');
		cleanup();
	});

	it('a field labels the tag list the user sees', async () => {
		const { host, cleanup } = mount(
			<RuiField required>
				<RuiLabel>Regions</RuiLabel>
				<RuiTagGroup name="regions" tags={[{ value: 'ca', label: 'California' }]} />
				<RuiFieldDescription>Pick where you live.</RuiFieldDescription>
			</RuiField>,
		);
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const managed = () => host.querySelector('[data-rui-managed-list]') as HTMLElement;

		group.setItems([{ value: 'ny', label: 'New York' }]);
		await settled();
		await expect.element(managed()).toHaveAccessibleName('Regions');
		await expect.element(managed()).toHaveAccessibleDescription('Pick where you live. Required');

		group.setItems([]);
		await settled();
		group.setItems([{ value: 'tx', label: 'Texas' }]);
		await settled();
		await expect.element(managed()).toHaveAccessibleName('Regions');
		await expect.element(managed()).toHaveAccessibleDescription('Pick where you live. Required');
		cleanup();
	});

	it('gives managed and authored chips an accessible name', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup
				tags={[
					{ value: 'js', label: 'JavaScript' },
					{ value: 'ts', label: 'TypeScript' },
				]}
			/>,
		);
		await settled();

		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		const authoredTags = Array.from(host.querySelectorAll<HTMLElement>('[data-tag-list] [data-tag]'));
		expect(authoredTags.map((tag) => tag.getAttribute('aria-label'))).toEqual(['JavaScript', 'TypeScript']);

		group.setItems([{ value: 'rs', label: 'Rust' }]);
		await settled();

		const managed = host.querySelector('[data-rui-managed-list]') as HTMLElement;
		expect(managed.querySelector('[data-tag]')?.getAttribute('aria-label')).toBe('Rust');
		cleanup();
	});

	it('does not remove an empty authored list when setItems has never run', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup>
				<RuiTagList />
			</RuiTagGroup>,
		);
		await settled();

		expect(host.querySelector('[data-tag-list]')).toBeTruthy();
		expect(host.querySelector('[data-rui-managed-list]')).toBeNull();
		cleanup();
	});

	it('removes the derived list when setItems receives an empty collection', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup>
				<RuiTagList>
					<RuiTag value="ca" label="California">
						California
					</RuiTag>
				</RuiTagList>
			</RuiTagGroup>,
		);
		await settled();

		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		group.setItems([{ value: 'ny', label: 'New York' }]);
		await settled();
		expect(host.querySelector('[data-rui-managed-list]')).toBeTruthy();

		group.setItems([]);
		await settled();
		expect(host.querySelector('[data-rui-managed-list]')).toBeNull();
		expect((host.querySelector('[data-tag-list]:not([data-rui-managed-list])') as HTMLElement).hidden).toBe(true);
		cleanup();
	});

	it('roves focus across tags with the arrow keys and keeps one tab stop', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup>
				<RuiTagList>
					<RuiTag value="a" label="A">
						A
					</RuiTag>
					<RuiTag value="b" label="B">
						B
					</RuiTag>
					<RuiTag value="c" label="C">
						C
					</RuiTag>
				</RuiTagList>
			</RuiTagGroup>,
		);
		await settled();

		const tags = Array.from(host.querySelectorAll<HTMLElement>('[data-tag]'));
		expect(tags.map((tag) => tag.tabIndex)).toEqual([0, -1, -1]);

		tags[0].focus();
		const arrow = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
		tags[0].dispatchEvent(arrow);
		expect(arrow.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(tags[1]);
		expect(tags.map((tag) => tag.tabIndex)).toEqual([-1, 0, -1]);

		tags[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
		expect(document.activeElement).toBe(tags[2]);
		tags[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		expect(document.activeElement).toBe(tags[0]);
		cleanup();
	});

	it('skips disabled tags when roving', async () => {
		const { host, cleanup } = mount(
			<RuiTagGroup>
				<RuiTagList>
					<RuiTag value="a" label="A">
						A
					</RuiTag>
					<RuiTag value="b" label="B" disabled>
						B
					</RuiTag>
					<RuiTag value="c" label="C">
						C
					</RuiTag>
				</RuiTagList>
			</RuiTagGroup>,
		);
		await settled();

		const tags = Array.from(host.querySelectorAll<HTMLElement>('[data-tag]'));
		tags[0].focus();
		tags[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

		expect(document.activeElement).toBe(tags[2]);
		expect(tags.map((tag) => tag.tabIndex)).toEqual([-1, -1, 0]);
		cleanup();
	});

	describe('when disabled', () => {
		async function mountDisabled() {
			const mounted = mount(
				<RuiTagGroup value={['imprinted']} disabled>
					<RuiTagList>
						<RuiTag value="imprinted" label="Imprinted">
							Imprinted
						</RuiTag>
					</RuiTagList>
				</RuiTagGroup>,
			);
			await settled();
			const group = mounted.host.querySelector('rui-tag-group') as RuiTagGroupElement;
			const events: string[] = [];
			group.addEventListener('rui-remove', () => events.push('rui-remove'));
			group.addEventListener('change', () => events.push('change'));
			return { ...mounted, group, events };
		}

		it('does not remove a tag when the remove control is clicked', async () => {
			const { host, group, events, cleanup } = await mountDisabled();

			host.querySelector<HTMLElement>('[data-tag-remove]')!.click();
			await settled();

			expect(events).toEqual([]);
			expect(group.value).toEqual(['imprinted']);
			cleanup();
		});

		it.each(['Delete', 'Backspace'])('does not remove a tag on %s', async (key) => {
			const { host, group, events, cleanup } = await mountDisabled();

			host.querySelector<HTMLElement>('[data-tag]')!.dispatchEvent(
				new KeyboardEvent('keydown', { key, bubbles: true }),
			);
			await settled();

			expect(events).toEqual([]);
			expect(group.value).toEqual(['imprinted']);
			cleanup();
		});

		it('disables the remove control and re-enables it with the group', async () => {
			const { host, group, cleanup } = await mountDisabled();
			const button = host.querySelector<HTMLButtonElement>('[data-tag-remove]')!;

			expect(button.disabled).toBe(true);

			group.disabled = false;
			await settled();
			expect(button.disabled).toBe(false);
			cleanup();
		});

		it.each(['Delete', 'Backspace'])('does not prevent default on %s', async (key) => {
			const { host, cleanup } = await mountDisabled();
			const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });

			host.querySelector<HTMLElement>('[data-tag]')!.dispatchEvent(event);

			expect(event.defaultPrevented).toBe(false);
			cleanup();
		});
	});

	describe('with an aria-disabled tag', () => {
		async function mountWithDisabledTag() {
			const mounted = mount(
				<RuiTagGroup value={['imprinted', 'tamed']}>
					<RuiTagList>
						<RuiTag value="imprinted" label="Imprinted">
							Imprinted
						</RuiTag>
						<RuiTag value="tamed" label="Tamed" disabled>
							Tamed
						</RuiTag>
					</RuiTagList>
				</RuiTagGroup>,
			);
			await settled();
			const group = mounted.host.querySelector('rui-tag-group') as RuiTagGroupElement;
			const tamed = mounted.host.querySelector<HTMLElement>('[data-value="tamed"]')!;
			const events: string[] = [];
			group.addEventListener('rui-remove', () => events.push('rui-remove'));
			return { ...mounted, group, tamed, events };
		}

		it('does not remove the tag when its remove control is clicked', async () => {
			const { group, tamed, events, cleanup } = await mountWithDisabledTag();
			const remove = tamed.querySelector<HTMLButtonElement>('[data-tag-remove]')!;
			expect(remove.disabled).toBe(true);

			remove.click();
			await settled();

			expect(events).toEqual([]);
			expect(group.value).toEqual(['imprinted', 'tamed']);
			cleanup();
		});

		it.each(['Delete', 'Backspace'])('ignores %s without preventing default', async (key) => {
			const { group, tamed, events, cleanup } = await mountWithDisabledTag();
			const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });

			tamed.dispatchEvent(event);
			await settled();

			expect(events).toEqual([]);
			expect(group.value).toEqual(['imprinted', 'tamed']);
			expect(event.defaultPrevented).toBe(false);
			cleanup();
		});

		it('still removes an enabled tag', async () => {
			const { host, group, events, cleanup } = await mountWithDisabledTag();
			const imprinted = host.querySelector<HTMLElement>('[data-value="imprinted"]')!;

			imprinted.querySelector<HTMLElement>('[data-tag-remove]')!.click();
			await settled();

			expect(events).toEqual(['rui-remove']);
			expect(group.value).toEqual(['tamed']);
			cleanup();
		});
	});

	describe('when reorderable', () => {
		const tags = [
			{ value: 'a', label: 'Alpha' },
			{ value: 'b', label: 'Beta' },
			{ value: 'c', label: 'Gamma' },
		];

		const names = (host: HTMLElement) =>
			[...host.querySelectorAll('[data-tag]')].map((tag) => tag.getAttribute('data-value'));

		const press = (target: Element, key: string) =>
			target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

		const pointer = (target: EventTarget, type: string, x: number) =>
			target.dispatchEvent(
				new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: 5 }),
			);

		it('lifts with Space, moves with arrows and drops, then applies the order and focuses the moved tag', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as HTMLElement;
			const reordered: unknown[] = [];
			group.addEventListener('rui-reorder', (event) => reordered.push((event as CustomEvent).detail));
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			first.focus();
			press(first, ' ');
			expect(first.getAttribute('data-sortable-state')).toBe('lifted');
			press(first, 'ArrowRight');
			press(first, 'ArrowRight');
			press(first, ' ');

			expect(names(host)).toEqual(['b', 'c', 'a']);
			expect(reordered).toEqual([{ value: 'a', from: 0, to: 2 }]);
			expect(document.activeElement).toBe(host.querySelector('[data-value="a"]'));
			expect(host.querySelector('[data-value="a"]')?.getAttribute('tabindex')).toBe('0');
			await announced();
			expect(host.querySelector('[aria-live="polite"]')?.textContent).toMatch(
				/Dropped Alpha, position 3 of 3\.$/,
			);
			cleanup();
		});

		it('moves a lifted tag toward the arrow pressed in a right-to-left layout', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			host.dir = 'rtl';
			await settled();
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			first.focus();
			press(first, ' ');
			press(first, 'ArrowLeft');
			press(first, ' ');

			expect(names(host)).toEqual(['b', 'a', 'c']);
			cleanup();
		});

		it('does not select on the lifting or dropping keys, and still selects with Enter', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as HTMLElement & { value: string[] };
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			press(first, ' ');
			expect(first.getAttribute('data-sortable-state')).toBe('lifted');
			expect(group.value).toEqual([]);
			press(first, 'Enter');
			expect(first.hasAttribute('data-sortable-state')).toBe(false);
			expect(group.value).toEqual([]);
			press(first, 'Enter');
			expect(group.value).toEqual(['a']);
			cleanup();
		});

		it('does not remove a lifted tag with Backspace or Delete', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as HTMLElement;
			const removed = vi.fn();
			group.addEventListener('rui-remove', removed);
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			press(first, ' ');
			press(first, 'Backspace');
			press(first, 'Delete');

			expect(removed).not.toHaveBeenCalled();
			expect(first.getAttribute('data-sortable-state')).toBe('lifted');
			cleanup();
		});

		it('has its live region before the first message', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();

			const region = host.querySelector('[aria-live="polite"]');
			expect(region).not.toBeNull();
			expect(region?.textContent).toBe('');
			press(host.querySelector('[data-value="a"]') as HTMLElement, ' ');
			await announced();
			expect(host.querySelector('[aria-live="polite"]')).toBe(region);
			expect(region?.textContent).not.toBe('');
			cleanup();
		});

		it('announces a repeated cancel message again', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const region = host.querySelector('[aria-live="polite"]') as HTMLElement;
			const seen: string[] = [];
			new MutationObserver(() => seen.push(region.textContent ?? '')).observe(region, {
				childList: true,
				characterData: true,
				subtree: true,
			});
			const first = host.querySelector('[data-value="a"]') as HTMLElement;
			first.focus();

			for (let round = 0; round < 2; round += 1) {
				press(first, ' ');
				await announced();
				press(first, 'Escape');
				await announced();
			}

			const cancels = seen.filter((text) => text.startsWith('Cancelled.'));
			expect(cancels).toHaveLength(2);
			expect(cancels[1]).toBe(cancels[0]);
			expect(seen.slice(-2)).toEqual(['', cancels[0]]);
			cleanup();
		});

		it('cancels with Escape and leaves the order alone', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as HTMLElement;
			const reordered = vi.fn();
			group.addEventListener('rui-reorder', reordered);
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			first.focus();
			press(first, ' ');
			press(first, 'ArrowRight');
			press(first, 'Escape');

			expect(names(host)).toEqual(['a', 'b', 'c']);
			expect(reordered).not.toHaveBeenCalled();
			expect(first.hasAttribute('data-sortable-state')).toBe(false);
			expect(document.activeElement).toBe(first);
			cleanup();
		});

		it('keeps arrow keys for reordering instead of roving focus while a tag is lifted', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			first.focus();
			press(first, ' ');
			press(first, 'ArrowRight');

			expect(document.activeElement).toBe(first);
			expect(first.getAttribute('data-sortable-state')).toBe('lifted');
			cleanup();
		});

		it('reorders by pointer drag', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={tags} />);
			await settled();
			const [first, , third] = [...host.querySelectorAll<HTMLElement>('[data-tag]')];
			const start = first.getBoundingClientRect();
			const end = third.getBoundingClientRect();

			pointer(first, 'pointerdown', start.left + 2);
			pointer(document, 'pointermove', end.left + end.width - 2);
			pointer(document, 'pointerup', end.left + end.width - 2);

			expect(names(host)).toEqual(['b', 'c', 'a']);
			cleanup();
		});

		it('reorders a derived list and keeps the new order', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={[]} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
			group.setItems(tags);
			await settled();
			const first = host.querySelector('[data-rui-managed-list] [data-value="a"]') as HTMLElement;

			first.focus();
			press(first, ' ');
			press(first, 'ArrowRight');
			press(first, ' ');
			await settled();

			expect(names(host)).toEqual(['b', 'a', 'c']);
			expect(document.activeElement?.getAttribute('data-value')).toBe('a');
			cleanup();
		});

		it('reorders a derived list by value while some tags are hidden', async () => {
			const all = [...tags, { value: 'd', label: 'Delta' }];
			const { host, cleanup } = mount(<RuiTagGroup reorderable tags={[]} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
			const moves: unknown[] = [];
			group.addEventListener('rui-reorder', (event) => moves.push((event as CustomEvent).detail));
			group.setItems(all);
			await settled();
			(host.querySelector('[data-rui-managed-list] [data-value="b"]') as HTMLElement).hidden = true;
			const first = host.querySelector('[data-rui-managed-list] [data-value="a"]') as HTMLElement;

			first.focus();
			press(first, ' ');
			press(first, 'ArrowRight');
			press(first, ' ');
			await settled();

			expect(names(host)).toEqual(['b', 'c', 'a', 'd']);
			expect(moves).toEqual([{ value: 'a', from: 0, to: 1 }]);
			cleanup();
		});

		it('does nothing unless reorderable, and Space keeps selecting', async () => {
			const { host, cleanup } = mount(<RuiTagGroup tags={tags} />);
			await settled();
			const group = host.querySelector('rui-tag-group') as HTMLElement & { value: string[] };
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			press(first, ' ');

			expect(first.hasAttribute('data-sortable-state')).toBe(false);
			expect(group.value).toEqual(['a']);
			cleanup();
		});

		it('does not lift when the group is disabled', async () => {
			const { host, cleanup } = mount(<RuiTagGroup reorderable disabled tags={tags} />);
			await settled();
			const first = host.querySelector('[data-value="a"]') as HTMLElement;

			press(first, ' ');

			expect(first.hasAttribute('data-sortable-state')).toBe(false);
			cleanup();
		});
	});
});

describe('RuiTagGroup range selection', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	function states(selectionMode: 'single' | 'multiple') {
		return mount(
			<RuiTagGroup label="States" selectionMode={selectionMode}>
				<RuiTagList>
					<RuiTag value="ca">California</RuiTag>
					<RuiTag value="ny">New York</RuiTag>
					<RuiTag value="or" disabled>
						Oregon
					</RuiTag>
					<RuiTag value="tx">Texas</RuiTag>
				</RuiTagList>
			</RuiTagGroup>,
		);
	}

	const tag = (host: HTMLElement, value: string) =>
		host.querySelector<HTMLElement>(`[data-tag][data-value="${value}"]`)!;

	it('selects the range of enabled tags from the anchor on Shift+click', async () => {
		const { host, cleanup } = states('multiple');
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;

		await userEvent.click(tag(host, 'ca'));
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(tag(host, 'tx'));
		await userEvent.keyboard('{/Shift}');

		expect(group.value).toEqual(['ca', 'ny', 'tx']);
		expect(tag(host, 'or').hasAttribute('data-selected')).toBe(false);
		cleanup();
	});

	it('extends the selection with Shift and an arrow', async () => {
		const { host, cleanup } = states('multiple');
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;

		await userEvent.click(tag(host, 'ca'));
		await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');

		expect(document.activeElement).toBe(tag(host, 'ny'));
		expect(group.value).toEqual(['ca', 'ny']);
		cleanup();
	});

	it('selects every enabled tag with Ctrl+A', async () => {
		const { host, cleanup } = states('multiple');
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;

		tag(host, 'ca').focus();
		await userEvent.keyboard('{Control>}a{/Control}');

		expect(group.value).toEqual(['ca', 'ny', 'tx']);
		cleanup();
	});

	it('keeps one selected tag in single mode under Shift+click, Shift+arrow and Ctrl+A', async () => {
		const { host, cleanup } = states('single');
		await settled();
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;

		await userEvent.click(tag(host, 'ca'));
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(tag(host, 'ny'));
		await userEvent.keyboard('{/Shift}');
		expect(group.value).toEqual(['ny']);
		await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
		expect(group.value).toEqual(['ny']);
		await userEvent.keyboard('{Control>}a{/Control}');
		expect(group.value).toEqual(['ny']);
		cleanup();
	});
});

describe('RuiTagGroup remove button names', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	const names = (host: ParentNode, list: string) =>
		Array.from(host.querySelectorAll(`${list} [data-tag-remove]`), (button) => button.getAttribute('aria-label'));

	it('follow `remove-label` on authored tags and on tags set from code', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (removeLabel: string) => (
			<RuiTagGroup label="Fruits" removeLabel={removeLabel} tags={[{ value: 'a', label: 'Apple' }]} />
		);
		root.render(view('Retirer {label}'));
		const group = host.querySelector('rui-tag-group') as RuiTagGroupElement;
		await vi.waitFor(() => expect(names(host, '[data-tag-list]')).toEqual(['Retirer Apple']));

		root.render(view('{label} entfernen'));
		await vi.waitFor(() => expect(names(host, '[data-tag-list]')).toEqual(['Apple entfernen']));

		group.setItems([{ value: 'b', label: 'Banana' }]);
		await vi.waitFor(() => expect(names(host, '[data-rui-managed-list]')).toEqual(['Banana entfernen']));
		root.unmount();
	});
});
