import { afterEach, describe, expect, it } from 'vitest';
import { colorSchemeBootScript } from '@ecopages/radiant-ui/helpers';
import { DOCS_COLOR_SCHEME_OPTIONS } from '@/lib/color-scheme';
import './theme-toggle.script';
import type { ThemeToggle } from './theme-toggle.script';

const root = document.documentElement;

/** Mounts the toggle and waits for its first-connect catch-up, which the host defers to a microtask. */
async function mount(value = 'system'): Promise<ThemeToggle> {
	document.body.innerHTML = `<theme-toggle value="${value}" label="Theme">
		<button type="button" data-cycle-toggle-button>
			<span data-cycle-value="system">System</span>
			<span data-cycle-value="light">Light</span>
			<span data-cycle-value="dark">Dark</span>
		</button>
	</theme-toggle>`;
	await Promise.resolve();
	return document.querySelector<ThemeToggle>('theme-toggle')!;
}

afterEach(() => {
	document.body.innerHTML = '';
	localStorage.clear();
	root.removeAttribute('class');
	root.removeAttribute('style');
	root.removeAttribute('data-theme');
	root.removeAttribute('data-color-scheme');
});

describe('theme toggle', () => {
	it('shows and applies the saved preference when it connects', async () => {
		localStorage.setItem('theme', 'dark');
		const toggle = await mount();
		expect(toggle.value).toBe('dark');
		expect(root.getAttribute('data-theme')).toBe('dark');
		expect(root.classList.contains('dark')).toBe(true);
		expect(root.style.colorScheme).toBe('dark');
	});

	it('falls back to system for a saved value outside the list', async () => {
		localStorage.setItem('theme', 'sepia');
		const toggle = await mount('dark');
		expect(toggle.value).toBe('system');
		expect(root.style.colorScheme).toBe('light dark');
	});

	it('saves and applies each press of the cycle button', async () => {
		localStorage.setItem('theme', 'system');
		const toggle = await mount();
		toggle.querySelector('button')!.click();
		expect(toggle.value).toBe('light');
		expect(localStorage.getItem('theme')).toBe('light');
		expect(root.getAttribute('data-theme')).toBe('light');
		expect(root.style.colorScheme).toBe('light');
		toggle.querySelector('button')!.click();
		expect(toggle.value).toBe('dark');
		expect(localStorage.getItem('theme')).toBe('dark');
		expect(root.getAttribute('data-theme')).toBe('dark');
		expect(root.classList.contains('dark')).toBe(true);
	});

	it('follows a choice saved in another tab', async () => {
		const toggle = await mount();
		localStorage.setItem('theme', 'dark');
		window.dispatchEvent(
			new StorageEvent('storage', { key: 'theme', newValue: 'dark', storageArea: localStorage }),
		);
		expect(toggle.value).toBe('dark');
		expect(root.getAttribute('data-theme')).toBe('dark');
	});

	it('applies the same markers as the head boot script', async () => {
		localStorage.setItem('theme', 'dark');
		new Function(colorSchemeBootScript(DOCS_COLOR_SCHEME_OPTIONS))();
		const booted = [root.className, root.getAttribute('data-theme'), root.style.colorScheme];
		root.removeAttribute('class');
		root.removeAttribute('style');
		root.removeAttribute('data-theme');

		await mount();

		expect([root.className, root.getAttribute('data-theme'), root.style.colorScheme]).toEqual(booted);
	});
});
