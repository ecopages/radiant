import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiListbox, RuiListboxOption, type RuiListboxOptionData } from './listbox';
import { RuiListbox as RuiListboxElement } from './listbox.script';
void RuiListboxElement;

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
	await customElements.whenDefined('rui-listbox');
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve, 0));
}

function optionsOf(host: ParentNode): HTMLElement[] {
	return Array.from(host.querySelectorAll('[role="option"]'));
}

describe('RuiListbox', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('puts tabindex on the first selected option in both modes', async () => {
		const { host, cleanup } = mount(
			<RuiListbox selectionMode="multiple" value={['banana', 'cherry']}>
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
				<RuiListboxOption value="cherry">Cherry</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();

		const options = optionsOf(host);
		expect(options[0].tabIndex).toBe(-1);
		expect(options[1].tabIndex).toBe(0);
		expect(options[2].tabIndex).toBe(-1);
		cleanup();
	});

	it('moves focus to and selects the option a typed character finds', async () => {
		const { host, cleanup } = mount(
			<RuiListbox value="apple">
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
				<RuiListboxOption value="cherry">Cherry</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();
		const options = optionsOf(host);
		options[0].focus();

		options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true, cancelable: true }));

		expect(document.activeElement).toBe(options[2]);
		expect((host.querySelector('rui-listbox') as RuiListboxElement).value).toEqual(['cherry']);
		cleanup();
	});

	it('skips hidden options when typing', async () => {
		const { host, cleanup } = mount(
			<RuiListbox value="apple">
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana" hidden>
					Banana
				</RuiListboxOption>
				<RuiListboxOption value="blueberry">Blueberry</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();
		const options = optionsOf(host);
		options[0].focus();

		options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true, cancelable: true }));

		expect(document.activeElement).toBe(options[2]);
		expect((host.querySelector('rui-listbox') as RuiListboxElement).value).toEqual(['blueberry']);
		cleanup();
	});

	it('takes the first visible enabled option as tab stop and validation anchor when nothing is selected', async () => {
		const { host, cleanup } = mount(
			<form>
				<RuiListbox name="fruit" required>
					<RuiListboxOption value="apple" hidden>
						Apple
					</RuiListboxOption>
					<RuiListboxOption value="banana" disabled>
						Banana
					</RuiListboxOption>
					<RuiListboxOption value="cherry">Cherry</RuiListboxOption>
				</RuiListbox>
			</form>,
		);
		await settled();

		const options = optionsOf(host);
		expect(options.map((option) => option.tabIndex)).toEqual([-1, -1, 0]);

		(host.querySelector('form') as HTMLFormElement).reportValidity();

		expect(document.activeElement).toBe(options[2]);
		cleanup();
	});

	it('has no tab stop and uses the fallback anchor when no option is available', async () => {
		const { host, cleanup } = mount(
			<form>
				<RuiListbox name="fruit" required>
					<RuiListboxOption value="banana" disabled>
						Banana
					</RuiListboxOption>
				</RuiListbox>
			</form>,
		);
		await settled();

		const [option] = optionsOf(host);
		expect(option.tabIndex).toBe(-1);

		(host.querySelector('form') as HTMLFormElement).reportValidity();

		expect(document.activeElement).not.toBe(option);
		cleanup();
	});

	it('renders an embedded listbox without a host and keeps its options out of the tab order', async () => {
		const { host, cleanup } = mount(
			<RuiListbox embedded value="apple">
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();

		expect(host.querySelector('rui-listbox')).toBeNull();
		expect(optionsOf(host)).toHaveLength(2);
		for (const option of optionsOf(host)) {
			expect(option.tabIndex).toBe(-1);
		}
		cleanup();
	});

	it('toggles multiple selection on click and moves focus without toggling on arrow', async () => {
		const { host, cleanup } = mount(
			<RuiListbox selectionMode="multiple" value={['apple']}>
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();

		const list = host.querySelector('rui-listbox') as RuiListboxElement;
		const options = optionsOf(host);
		options[1].click();
		await settled();

		expect(list.value).toEqual(['apple', 'banana']);
		expect(options[1].getAttribute('aria-selected')).toBe('true');

		options[1].focus();
		options[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
		await settled();

		expect(list.value).toEqual(['apple', 'banana']);
		expect(document.activeElement).toBe(options[0]);

		options[0].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
		await settled();
		expect(list.value).toEqual(['banana']);
		cleanup();
	});

	it('keeps focus on the option when the listbox is disabled and an arrow key is pressed', async () => {
		const { host, cleanup } = mount(
			<RuiListbox value="apple" disabled>
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();

		const options = optionsOf(host);
		options[0].focus();
		options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));

		expect(document.activeElement).toBe(options[0]);
		cleanup();
	});

	it('selects the option an arrow key moves to in single mode', async () => {
		const { host, cleanup } = mount(
			<RuiListbox value="apple">
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
			</RuiListbox>,
		);
		await settled();

		const list = host.querySelector('rui-listbox') as RuiListboxElement;
		const options = optionsOf(host);
		options[0].focus();
		options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		await settled();

		expect(list.value).toEqual(['banana']);
		expect(document.activeElement).toBe(options[1]);
		expect(options.map((option) => option.tabIndex)).toEqual([-1, 0]);
		cleanup();
	});
});

describe('RuiListbox range selection', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	function fruits(selectionMode: 'single' | 'multiple') {
		return mount(
			<RuiListbox selectionMode={selectionMode} label="Fruit">
				<RuiListboxOption value="apple">Apple</RuiListboxOption>
				<RuiListboxOption value="banana">Banana</RuiListboxOption>
				<RuiListboxOption value="cherry" disabled>
					Cherry
				</RuiListboxOption>
				<RuiListboxOption value="date">Date</RuiListboxOption>
			</RuiListbox>,
		);
	}

	const option = (host: HTMLElement, value: string) =>
		host.querySelector<HTMLElement>(`[role="option"][data-value="${value}"]`)!;

	it('selects the range from the anchor on Shift+click, skipping disabled options', async () => {
		const { host, cleanup } = fruits('multiple');
		await settled();
		const listbox = host.querySelector('rui-listbox') as RuiListboxElement;

		await userEvent.click(option(host, 'apple'));
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(option(host, 'date'));
		await userEvent.keyboard('{/Shift}');

		expect(listbox.value).toEqual(['apple', 'banana', 'date']);
		expect(option(host, 'banana').getAttribute('aria-selected')).toBe('true');
		expect(option(host, 'cherry').getAttribute('aria-selected')).toBe('false');
		cleanup();
	});

	it('extends the selection with Shift+ArrowDown', async () => {
		const { host, cleanup } = fruits('multiple');
		await settled();
		const listbox = host.querySelector('rui-listbox') as RuiListboxElement;

		await userEvent.click(option(host, 'apple'));
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');

		expect(document.activeElement).toBe(option(host, 'banana'));
		expect(listbox.value).toEqual(['apple', 'banana']);
		expect(option(host, 'banana').tabIndex).toBe(0);
		expect(option(host, 'apple').tabIndex).toBe(-1);
		cleanup();
	});

	it('selects every enabled option with Ctrl+A', async () => {
		const { host, cleanup } = fruits('multiple');
		await settled();
		const listbox = host.querySelector('rui-listbox') as RuiListboxElement;

		option(host, 'apple').focus();
		await userEvent.keyboard('{Control>}a{/Control}');

		expect(listbox.value).toEqual(['apple', 'banana', 'date']);
		cleanup();
	});

	it('keeps one selected option in single mode under Shift+click, Shift+ArrowDown and Ctrl+A', async () => {
		const { host, cleanup } = fruits('single');
		await settled();
		const listbox = host.querySelector('rui-listbox') as RuiListboxElement;

		await userEvent.click(option(host, 'apple'));
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(option(host, 'banana'));
		await userEvent.keyboard('{/Shift}');
		expect(listbox.value).toEqual(['banana']);
		await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
		expect(listbox.value).toEqual(['apple']);
		await userEvent.keyboard('{Control>}a{/Control}');
		expect(listbox.value).toEqual(['apple']);
		cleanup();
	});
});

describe('RuiListbox option descriptions', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(['single', 'multiple'] as const)(
		'names an option by its label and describes it by its description in %s mode',
		async (selectionMode) => {
			const { host, cleanup } = mount(
				<RuiListbox
					label="Plan"
					selectionMode={selectionMode}
					value={['free']}
					options={[
						{ value: 'free', label: 'Free', description: 'One project' },
						{ value: 'pro', label: 'Pro' },
					]}
				/>,
			);
			await settled();

			const [free, pro] = optionsOf(host);
			await expect.element(free).toHaveAccessibleName('Free');
			await expect.element(free).toHaveAccessibleDescription('One project');
			await expect.element(pro).toHaveAccessibleName('Pro');
			expect(pro.hasAttribute('aria-describedby')).toBe(false);
			cleanup();
		},
	);

	it('finds an option with a composed label by the label, not the description', async () => {
		const { host, cleanup } = mount(
			<RuiListbox
				options={[
					{ value: 'free', label: <strong>Free</strong>, description: 'One project' },
					{ value: 'pro', label: <strong>Pro</strong>, description: 'Ten projects' },
				]}
			/>,
		);
		await settled();

		const [free, pro] = optionsOf(host);
		free.focus();
		await userEvent.keyboard('p');

		expect(document.activeElement).toBe(pro);
		await expect.element(pro).toHaveAccessibleName('Pro');
		cleanup();
	});

	it('follows the descriptions a later render adds and removes', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (options: RuiListboxOptionData[]) => <RuiListbox options={options} />;
		root.render(view([{ value: 'free', label: 'Free', description: 'One project' }]));
		await settled();

		root.render(
			view([
				{ value: 'free', label: 'Free' },
				{ value: 'pro', label: 'Pro', description: 'Ten projects' },
			]),
		);
		await settled();

		const [free, pro] = optionsOf(host);
		expect(free.hasAttribute('aria-describedby')).toBe(false);
		await expect.element(pro).toHaveAccessibleDescription('Ten projects');
		root.unmount();
	});

	it('keeps the ids an author lists beside the description', async () => {
		const { host, cleanup } = mount(
			<div>
				<p id="hint">Billed monthly</p>
				<RuiListbox label="Plan">
					<RuiListboxOption value="free" aria-describedby="hint">
						Free
						<span data-option-description aria-hidden="true">
							One project
						</span>
					</RuiListboxOption>
				</RuiListbox>
			</div>,
		);
		await settled();

		await expect.element(optionsOf(host)[0]).toHaveAccessibleDescription('Billed monthly One project');
		cleanup();
	});
});
