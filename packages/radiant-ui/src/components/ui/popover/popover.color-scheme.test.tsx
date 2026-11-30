import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import '../../../styles/radiant-ui.css';
import { RuiPopover } from './popover';
import { RuiPopover as RuiPopoverElement } from './popover.script';
void RuiPopoverElement;

/** Resolved `color` and `background-color` of a probe inside `scope`, from the `light-dark()` tokens. */
function tokens(scope: HTMLElement): string {
	const probe = scope.appendChild(document.createElement('i'));
	probe.style.cssText = 'color: var(--primary); background-color: var(--surface);';
	const style = getComputedStyle(probe);
	return `${style.color} | ${style.backgroundColor}`;
}

function pinned(scheme: 'light' | 'dark'): string {
	const scope = document.body.appendChild(document.createElement('div'));
	scope.style.colorScheme = scheme;
	const value = tokens(scope);
	scope.remove();
	return value;
}

async function openInRegion(scheme: 'light' | 'dark'): Promise<HTMLElement> {
	const region = document.createElement('section');
	region.style.colorScheme = scheme;
	document.body.append(region);
	createRoot(region).render(
		<RuiPopover trigger={<button type="button">Open</button>}>
			<p>Inside</p>
		</RuiPopover>,
	);
	const host = region.querySelector('rui-popover') as RuiPopoverElement;
	await host.updateComplete;
	host.setOpen(true);
	await host.updateComplete;
	const surface = document.querySelector('[data-ref="surface"]') as HTMLElement;
	expect(surface.parentElement).toBe(document.body);
	return surface;
}

describe('rui-popover color scheme', () => {
	afterEach(() => {
		document.body.innerHTML = '';
		document.documentElement.removeAttribute('style');
	});

	it('resolves dark tokens on a surface opened from a dark region of a light page', async () => {
		document.documentElement.style.colorScheme = 'light';
		const dark = pinned('dark');

		const surface = await openInRegion('dark');

		expect(tokens(surface)).toBe(dark);
		expect(dark).not.toBe(pinned('light'));
	});

	it('resolves light tokens on a surface opened from a light region of a dark page', async () => {
		document.documentElement.style.colorScheme = 'dark';
		const light = pinned('light');

		const surface = await openInRegion('light');

		expect(tokens(surface)).toBe(light);
	});
});
