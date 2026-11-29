import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
import './radiant-ui.css';

const TOKENS = ['--primary', '--surface', '--background', '--on-background', '--border', '--color-primary'];

function probeStyle(host: HTMLElement): CSSStyleDeclaration {
	const probe = host.appendChild(document.createElement('i'));
	probe.dataset.probe = '';
	probe.style.cssText = 'color: var(--primary); background-color: var(--surface); border-color: var(--border);';
	return getComputedStyle(probe);
}

/** Resolved `color`, `background-color` and `border-color` of a probe whose tokens are `light-dark()` pairs. */
function resolve(host: HTMLElement): string {
	const style = probeStyle(host);
	return [style.color, style.backgroundColor, style.borderColor].join(' | ');
}

function mount(markup: string): HTMLElement {
	document.body.innerHTML = markup;
	return document.body.firstElementChild as HTMLElement;
}

function pinned(scheme: 'light' | 'dark'): string {
	const host = mount(`<div style="color-scheme: ${scheme}"></div>`);
	return resolve(host);
}

async function emulateSystemScheme(value: 'light' | 'dark' | ''): Promise<void> {
	await cdp().send('Emulation.setEmulatedMedia', {
		features: [{ name: 'prefers-color-scheme', value }],
	});
}

afterEach(async () => {
	document.body.innerHTML = '';
	document.documentElement.className = '';
	document.documentElement.removeAttribute('style');
	await emulateSystemScheme('');
});

describe('Radiant Default switches colors on color-scheme', () => {
	it('keeps the light and dark palettes distinct', () => {
		expect(pinned('dark')).not.toBe(pinned('light'));
	});

	it('resolves the dark values under .dark', () => {
		const dark = pinned('dark');
		const host = mount('<div class="dark"></div>');
		expect(resolve(host)).toBe(dark);
	});

	it('resolves the light values under .light inside a dark page', () => {
		const light = pinned('light');
		document.documentElement.classList.add('dark');
		const host = mount('<div class="light"></div>');
		expect(resolve(host)).toBe(light);
	});

	it('resolves the dark values from color-scheme alone, with no class', () => {
		const dark = pinned('dark');
		document.documentElement.style.colorScheme = 'dark';
		const host = mount('<div></div>');
		expect(host.closest('.dark')).toBeNull();
		expect(resolve(host)).toBe(dark);
	});

	it('resolves the dark values from a data attribute that sets color-scheme', () => {
		const dark = pinned('dark');
		const style = document.head.appendChild(document.createElement('style'));
		style.textContent = `[data-theme='dark'] { color-scheme: dark; }`;
		document.documentElement.dataset.theme = 'dark';
		const host = mount('<div></div>');
		expect(resolve(host)).toBe(dark);
		style.remove();
		delete document.documentElement.dataset.theme;
	});

	it('follows the system scheme with no marker', async () => {
		const light = pinned('light');
		const dark = pinned('dark');

		await emulateSystemScheme('dark');
		expect(resolve(mount('<div></div>'))).toBe(dark);

		await emulateSystemScheme('light');
		expect(resolve(mount('<div></div>'))).toBe(light);
	});

	it('resolves light values in a nested light region of a dark page', () => {
		const light = pinned('light');
		const dark = pinned('dark');
		document.documentElement.classList.add('dark');
		const host = mount('<section><div style="color-scheme: light"></div></section>');
		expect(resolve(host)).toBe(dark);
		expect(resolve(host.firstElementChild as HTMLElement)).toBe(light);
	});

	it('keeps the tokens as plain custom properties so each scope resolves its own value', () => {
		const host = mount('<div class="dark"></div>');
		const value = getComputedStyle(host).getPropertyValue(TOKENS[0]);
		expect(value).toContain('light-dark(');
	});
});
