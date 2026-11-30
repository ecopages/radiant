import { afterEach, describe, expect, it } from 'vitest';
import { DOCS_MODE_QUERY_KEY } from '@/lib/docs-theme-preview';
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
	history.replaceState(history.state, '', '/');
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
		expect(window.location.search).toContain(`${DOCS_MODE_QUERY_KEY}=dark`);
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

	it("keeps a shared link's mode when another tab saves a choice", async () => {
		history.replaceState(history.state, '', `/?${DOCS_MODE_QUERY_KEY}=dark`);
		const toggle = await mount();
		localStorage.setItem('theme', 'light');
		window.dispatchEvent(
			new StorageEvent('storage', { key: 'theme', newValue: 'light', storageArea: localStorage }),
		);
		expect(toggle.value).toBe('dark');
		expect(root.getAttribute('data-theme')).toBe('dark');
	});

	it('follows another tab after the visitor chose a mode, though the choice is now in the URL', async () => {
		const toggle = await mount();
		toggle.querySelector('button')!.click();
		expect(window.location.search).toContain(DOCS_MODE_QUERY_KEY);
		localStorage.setItem('theme', 'dark');
		window.dispatchEvent(
			new StorageEvent('storage', { key: 'theme', newValue: 'dark', storageArea: localStorage }),
		);
		expect(toggle.value).toBe('dark');
	});

	it("shows a shared link's mode without replacing the saved choice", async () => {
		localStorage.setItem('theme', 'light');
		history.replaceState(history.state, '', `/?${DOCS_MODE_QUERY_KEY}=dark`);
		const toggle = await mount();
		expect(toggle.value).toBe('dark');
		expect(root.getAttribute('data-theme')).toBe('dark');
		expect(localStorage.getItem('theme')).toBe('light');
	});
});
