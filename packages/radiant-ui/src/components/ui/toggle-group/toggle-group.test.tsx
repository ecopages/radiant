import type { JsxRenderable } from '@ecopages/jsx';
import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RuiField, RuiFieldError } from '../field';
import { RuiLabel } from '../label';
import { RuiForm } from '../form';
import { RuiToggleGroup, RuiToggleGroupItem, type RuiToggleGroupViewProps } from './toggle-group';

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe('RuiToggleGroup', () => {
	afterEach(() => document.body.replaceChildren());

	async function mount(view: JsxRenderable) {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(view);
		await settle();
		return container;
	}
	const Styles = (props: RuiToggleGroupViewProps) => (
		<RuiToggleGroup name="style" label="Text style" {...props}>
			<RuiToggleGroupItem value="bold">Bold</RuiToggleGroupItem>
			<RuiToggleGroupItem value="italic" disabled>
				Italic
			</RuiToggleGroupItem>
			<RuiToggleGroupItem value="underline">Underline</RuiToggleGroupItem>
		</RuiToggleGroup>
	);
	const buttons = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('button[data-value]')];
	const pressed = (root: Element) =>
		buttons(root)
			.filter((button) => button.getAttribute('aria-pressed') === 'true')
			.map((button) => button.dataset.value);

	it('presses one button at a time, and releases it on a second press', async () => {
		const root = await mount(<Styles value="bold" />);
		const host = root.querySelector('rui-toggle-group')!;
		const heard: unknown[] = [];
		host.addEventListener('input', (event) => heard.push([event.type, event.target === host, ...host.value]));
		host.addEventListener('change', (event) => heard.push([event.type, event.target === host, ...host.value]));

		await userEvent.click(buttons(root)[2]);
		expect(pressed(root)).toEqual(['underline']);
		expect(heard).toEqual([
			['input', true, 'underline'],
			['change', true, 'underline'],
		]);

		await userEvent.click(buttons(root)[2]);
		expect(pressed(root)).toEqual([]);
	});

	it('presses several in multiple mode and submits an entry for each', async () => {
		const root = await mount(
			<form>
				<Styles selectionMode="multiple" value="bold" />
			</form>,
		);
		await userEvent.click(buttons(root)[2]);

		expect(pressed(root)).toEqual(['bold', 'underline']);
		const form = root.querySelector('form')!;
		expect(new FormData(form).getAll('style')).toEqual(['bold', 'underline']);

		form.reset();
		await settle();
		expect(pressed(root)).toEqual(['bold']);
	});

	it('keeps the last pressed button pressed while it is required', async () => {
		const root = await mount(<Styles required value="bold" />);
		await userEvent.click(buttons(root)[0]);
		expect(pressed(root)).toEqual(['bold']);
	});

	it('is one tab stop on the pressed button, and the arrow keys skip a disabled one and press nothing', async () => {
		const root = await mount(<Styles value="underline" />);
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(buttons(root)[2]);

		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(buttons(root)[0]);
		expect(pressed(root)).toEqual(['underline']);

		await userEvent.keyboard(' ');
		expect(pressed(root)).toEqual(['bold']);
		expect(document.activeElement).toBe(buttons(root)[0]);
	});

	it('disables every button, and only its own ones again when it is enabled', async () => {
		const root = await mount(<Styles disabled />);
		const disabled = () => buttons(root).map((button) => button.disabled);
		expect(disabled()).toEqual([true, true, true]);

		root.querySelector('rui-toggle-group')!.disabled = false;
		await settle();
		expect(disabled()).toEqual([false, true, false]);
	});

	it('follows a button whose own disabled state or value changes later', async () => {
		const root = await mount(<Styles value="strike" />);
		const [bold, italic] = buttons(root);
		bold.setAttribute('data-disabled', '');
		italic.removeAttribute('data-disabled');
		italic.dataset.value = 'strike';
		await settle();
		expect(buttons(root).map((button) => button.disabled)).toEqual([true, false, false]);
		expect(pressed(root)).toEqual(['strike']);
	});

	it('says that it is required without a field around it', async () => {
		const root = await mount(<Styles required />);
		const described = () => {
			const id = root.querySelector('[role="group"]')!.getAttribute('aria-describedby');
			return id && document.getElementById(id)!.textContent;
		};
		expect(described()).toBe('Required');

		root.querySelector('rui-toggle-group')!.required = false;
		await settle();
		expect(described()).toBeNull();
	});

	it('presses a button that arrives after the value', async () => {
		const root = await mount(<Styles value="strike" />);
		const late = buttons(root)[0].cloneNode(true) as HTMLButtonElement;
		late.dataset.value = 'strike';
		root.querySelector('[role="group"]')!.append(late);
		await settle();
		expect(pressed(root)).toEqual(['strike']);
	});

	it('is one control of a field: labelled, required and submitted as a list', async () => {
		const submitted = vi.fn();
		const root = await mount(
			<RuiForm onSubmit={submitted}>
				<RuiField rules={{ required: 'Pick a day' }}>
					<RuiLabel>Days</RuiLabel>
					<RuiToggleGroup name="days" selectionMode="multiple">
						<RuiToggleGroupItem value="mon">Mon</RuiToggleGroupItem>
						<RuiToggleGroupItem value="tue">Tue</RuiToggleGroupItem>
					</RuiToggleGroup>
					<RuiFieldError />
				</RuiField>
				<button type="submit">Send</button>
			</RuiForm>,
		);
		const group = root.querySelector('[role="group"]')!;
		const label = document.getElementById(group.getAttribute('aria-labelledby')!);
		expect(label!.textContent!.trim()).toBe('Days');
		expect(group.hasAttribute('aria-required')).toBe(false);

		const send = root.querySelector<HTMLElement>('button[type="submit"]')!;
		await userEvent.click(send);
		await vi.waitFor(() => expect(root.textContent).toContain('Pick a day'));
		expect(submitted).not.toHaveBeenCalled();

		await userEvent.click(buttons(root)[1]);
		await userEvent.click(send);
		await vi.waitFor(() => expect(submitted).toHaveBeenCalledOnce());
		expect(submitted.mock.calls[0][0]).toEqual({ days: ['tue'] });
	});
});
