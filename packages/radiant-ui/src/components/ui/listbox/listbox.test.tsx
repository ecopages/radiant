import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiListbox, RuiListboxOption } from './listbox';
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
