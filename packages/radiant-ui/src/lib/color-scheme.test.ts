import { afterEach, describe, expect, it, vi } from 'vitest';
import { ColorSchemeController } from '../controllers/color-scheme-controller';
import {
	COLOR_SCHEME_PREFERENCES,
	colorSchemeBootScript,
	colorSchemeValue,
	resolveColorScheme,
	type ColorSchemeBootOptions,
} from './color-scheme';

const root = document.documentElement;

function run(options?: ColorSchemeBootOptions): void {
	new Function(colorSchemeBootScript(options))();
}

function snapshot(): { preference: string | null; scheme: string; classes: string; theme: string | null } {
	return {
		preference: root.getAttribute('data-color-scheme'),
		scheme: root.style.colorScheme,
		classes: root.className,
		theme: root.getAttribute('data-theme'),
	};
}

afterEach(() => {
	localStorage.clear();
	root.removeAttribute('class');
	root.removeAttribute('style');
	root.removeAttribute('data-color-scheme');
	root.removeAttribute('data-theme');
	history.replaceState(history.state, '', '/');
});

describe('color scheme helpers', () => {
	it('resolves system through the system scheme and pins the rest', () => {
		expect(resolveColorScheme('system', true)).toBe('dark');
		expect(resolveColorScheme('system', false)).toBe('light');
		expect(resolveColorScheme('light', true)).toBe('light');
		expect(resolveColorScheme('dark', false)).toBe('dark');
	});

	it('writes light dark for system and the scheme otherwise', () => {
		expect(colorSchemeValue('system')).toBe('light dark');
		expect(colorSchemeValue('dark')).toBe('dark');
	});
});

describe('colorSchemeBootScript', () => {
	it('applies the saved preference to <html> with no controller loaded', () => {
		localStorage.setItem('rui-color-scheme', 'dark');
		run();
		expect(snapshot()).toEqual({ preference: 'dark', scheme: 'dark', classes: 'dark', theme: null });
	});

	it('treats missing, unknown and blocked storage as system', () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new DOMException('blocked', 'SecurityError');
		});
		run();
		expect(root.getAttribute('data-color-scheme')).toBe('system');
		vi.restoreAllMocks();
		run();
		expect(root.getAttribute('data-color-scheme')).toBe('system');
		expect(root.style.colorScheme).toBe('light dark');
		localStorage.setItem('rui-color-scheme', 'sepia');
		run();
		expect(root.getAttribute('data-color-scheme')).toBe('system');
	});

	it('uses the storage key, attributes and classes it is given', () => {
		localStorage.setItem('theme', 'light');
		run({ storageKey: 'theme', preferenceAttribute: 'data-color-scheme', attribute: 'data-theme', classes: false });
		expect(snapshot()).toEqual({ preference: 'light', scheme: 'light', classes: '', theme: 'light' });
	});

	it('lets a query parameter override the saved preference without saving it', () => {
		localStorage.setItem('rui-color-scheme', 'light');
		history.replaceState(history.state, '', '/?mode=dark');
		run({ queryKey: 'mode' });
		expect(root.getAttribute('data-color-scheme')).toBe('dark');
		expect(localStorage.getItem('rui-color-scheme')).toBe('light');
	});

	it.each(COLOR_SCHEME_PREFERENCES)('leaves the page the way ColorSchemeController does for %s', (preference) => {
		const options = { attribute: 'data-theme' };
		localStorage.setItem('rui-color-scheme', preference);
		run(options);
		const booted = snapshot();
		root.removeAttribute('class');
		root.removeAttribute('style');
		root.removeAttribute('data-color-scheme');
		root.removeAttribute('data-theme');

		const controller = new ColorSchemeController(options);
		controller.attach();
		expect(snapshot()).toEqual(booted);
		controller.destroy();
	});
});
