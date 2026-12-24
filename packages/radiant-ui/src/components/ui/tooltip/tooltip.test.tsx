import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiInput } from '../input';
import { RuiTooltip } from './tooltip';
import { RuiTooltip as RuiTooltipScript } from './tooltip.script';
import { RuiMenuButton } from '../menu-button';
import { RuiMenuButton as RuiMenuButtonScript } from '../menu-button/menu-button.script';
void RuiTooltipScript;
void RuiMenuButtonScript;

const rendered = (host: Element) => (host as Element & { updateComplete: Promise<void> }).updateComplete;

describe('RuiTooltip', () => {
	afterEach(() => {
		document.body.innerHTML = '';
		vi.useRealTimers();
	});

	it('renders one trigger and one tooltip surface that the trigger describes', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes">
				<button type="button">Save</button>
			</RuiTooltip>,
		);
		const button = container.querySelector('button');

		await rendered(container.querySelector('rui-tooltip')!);
		expect(button?.getAttribute('aria-describedby')).toBeTruthy();

		const surfaces = container.querySelectorAll('[role="tooltip"]');
		expect(container.querySelectorAll('[data-ref="trigger"]')).toHaveLength(1);
		expect(surfaces).toHaveLength(1);
		expect(surfaces[0]?.id).toBe(button?.getAttribute('aria-describedby'));
	});

	it('mirrors a changed content attribute into the tooltip surface', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes">
				<button type="button">Save</button>
			</RuiTooltip>,
		);
		const host = container.querySelector('rui-tooltip') as HTMLElement;
		const surface = container.querySelector('[role="tooltip"]');

		host.setAttribute('content', 'Saved');

		await rendered(host);
		expect(surface?.textContent).toBe('Saved');
	});

	it('closes an open tooltip on Escape', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes">
				<button type="button">Save</button>
			</RuiTooltip>,
		);
		const button = container.querySelector('button') as HTMLButtonElement;
		const surface = container.querySelector('[role="tooltip"]') as HTMLElement;
		await rendered(container.querySelector('rui-tooltip')!);
		expect(button.getAttribute('aria-describedby')).toBeTruthy();

		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		button.focus();
		vi.advanceTimersByTime(200);
		expect(surface.hidden).toBe(false);

		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(surface.hidden).toBe(true);
	});

	it('shows on keyboard focus of a wrapped host that owns its own trigger part', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="More">
				<RuiMenuButton trigger="Menu" items={[{ value: 'alpha', label: 'Alpha' }]} />
			</RuiTooltip>,
		);
		const surface = container.querySelector('rui-tooltip > .rui-tooltip > [role="tooltip"]') as HTMLElement;
		expect(surface).toBeTruthy();

		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		(container.querySelector('rui-menu-button [data-ref="trigger"]') as HTMLElement).dispatchEvent(
			new FocusEvent('focusin', { bubbles: true }),
		);

		vi.advanceTimersByTime(200);
		expect(surface.hidden).toBe(false);
	});

	it('keeps the ids its trigger already lists, before and after it leaves', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes">
				<button type="button" aria-describedby="hint">
					Save
				</button>
			</RuiTooltip>,
		);
		const host = container.querySelector('rui-tooltip') as HTMLElement;
		const button = container.querySelector('button')!;
		const surface = container.querySelector('[role="tooltip"]')!;
		await rendered(host);
		expect(button.getAttribute('aria-describedby')).toBe(`hint ${surface.id}`);

		host.setAttribute('content', 'Saved');
		await rendered(host);
		expect(button.getAttribute('aria-describedby')).toBe(`hint ${surface.id}`);

		host.remove();
		expect(button.getAttribute('aria-describedby')).toBe('hint');
	});

	it('replaces the id a server render gave its surface', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		container.innerHTML = `<rui-tooltip content="Save"><span data-ref="trigger"
			><button aria-describedby="hint server-tip">Save</button></span
			><span data-ref="tooltip" role="tooltip" id="server-tip" hidden>Save</span></rui-tooltip>`;
		const surface = container.querySelector('[role="tooltip"]')!;

		await vi.waitFor(() => expect(surface.id).not.toBe('server-tip'));
		expect(container.querySelector('button')!.getAttribute('aria-describedby')).toBe(`hint ${surface.id}`);
	});

	it('leaves the description and error of a field around it announced', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiField>
				<RuiTooltip content="As on your passport">
					<RuiInput />
				</RuiTooltip>
				<RuiFieldDescription>First and last</RuiFieldDescription>
				<RuiFieldError error="Enter a name" />
			</RuiField>,
		);
		const input = container.querySelector('input')!;

		await expect.element(input).toHaveAccessibleDescription(/First and last/);
		await expect.element(input).toHaveAccessibleDescription(/Enter a name/);
		await expect.element(input).toHaveAccessibleDescription(/As on your passport/);
	});

	it('stays while its trigger has keyboard focus and the pointer crosses it, and hides on blur', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes" delay={0}>
				<button type="button">Save</button>
			</RuiTooltip>,
		);
		const host = container.querySelector('rui-tooltip') as HTMLElement;
		const button = container.querySelector('button')!;
		const surface = container.querySelector('[role="tooltip"]') as HTMLElement;
		await rendered(host);
		await userEvent.tab();
		expect(document.activeElement).toBe(button);
		expect(surface.hidden).toBe(false);

		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		host.dispatchEvent(new PointerEvent('pointerenter'));
		host.dispatchEvent(new PointerEvent('pointerleave'));
		vi.advanceTimersByTime(1000);
		expect(surface.hidden).toBe(false);

		button.blur();
		vi.advanceTimersByTime(1000);
		expect(surface.hidden).toBe(true);
	});

	it('waits the close delay before it hides', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes" delay={0} closeDelay={0}>
				<button type="button">Save</button>
			</RuiTooltip>,
		);
		const host = container.querySelector('rui-tooltip')!;
		const surface = container.querySelector<HTMLElement>('[role="tooltip"]')!;
		await rendered(host);

		host.dispatchEvent(new PointerEvent('pointerenter'));
		expect(surface.hidden).toBe(false);
		host.dispatchEvent(new PointerEvent('pointerleave'));
		expect(surface.hidden).toBe(true);
	});

	it('hides when the pointer leaves a button it pressed', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes" delay={0}>
				<button type="button">Save</button>
			</RuiTooltip>,
		);
		const host = container.querySelector('rui-tooltip') as HTMLElement;
		const surface = container.querySelector('[role="tooltip"]') as HTMLElement;
		await rendered(host);
		await userEvent.click(container.querySelector('button')!);
		expect(surface.hidden).toBe(false);

		host.dispatchEvent(new PointerEvent('pointerleave'));
		await vi.waitFor(() => expect(surface.hidden).toBe(true));
	});

	it('describes its trigger again once shown after the app changed the description', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes" delay={0}>
				<button type="button" aria-describedby="hint">
					Save
				</button>
			</RuiTooltip>,
		);
		const button = container.querySelector('button')!;
		await rendered(container.querySelector('rui-tooltip')!);
		button.setAttribute('aria-describedby', 'error');

		button.focus();
		expect(button.getAttribute('aria-describedby')).toBe(
			`error ${container.querySelector('[role="tooltip"]')!.id}`,
		);
	});

	it('stays while a trigger part that is itself the button has keyboard focus', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		container.innerHTML = `<rui-tooltip content="Save" delay="0"><button data-ref="trigger">Save</button
			><span data-ref="tooltip" role="tooltip" hidden>Save</span></rui-tooltip>`;
		const host = container.querySelector('rui-tooltip') as HTMLElement;
		const surface = container.querySelector('[role="tooltip"]') as HTMLElement;
		await vi.waitFor(() => expect(surface.id).not.toBe(''));
		await userEvent.tab();
		expect(surface.hidden).toBe(false);

		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		host.dispatchEvent(new PointerEvent('pointerleave'));
		vi.advanceTimersByTime(1000);
		expect(surface.hidden).toBe(false);
	});

	it('leaves a trigger alone when it is removed before it connects', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTooltip content="Save your changes">
				<button type="button" aria-describedby="hint">
					Save
				</button>
			</RuiTooltip>,
		);
		const button = container.querySelector('button')!;
		container.querySelector('rui-tooltip')!.remove();

		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(button.getAttribute('aria-describedby')).toBe('hint');
	});
});
