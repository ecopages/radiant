import { COLOR_SCHEME_PREFERENCES } from '@ecopages/radiant-ui/helpers';
import { keepDocsThemeStylesheetLast, writeDocsThemeMode } from '@/lib/docs-theme-preview';

keepDocsThemeStylesheetLast();

/**
 * @remarks
 * Keeps a shareable link's `?rui-mode` equal to the mode chosen with the docs kit's theme toggle, so a reload or a
 * shared link shows the same scheme. `rui-change` bubbles from the toggle, a `rui-cycle-toggle`.
 */
document.addEventListener('rui-change', (event) => {
	if (!(event instanceof CustomEvent) || !(event.target instanceof Element)) return;
	if (event.target.localName !== 'docs-theme-toggle') return;
	const detail: unknown = event.detail;
	const value = typeof detail === 'object' && detail !== null && 'value' in detail ? detail.value : undefined;
	const mode = COLOR_SCHEME_PREFERENCES.find((preference) => preference === value);
	if (mode) writeDocsThemeMode(mode);
});
