/** What a visitor chose: follow the system, or pin a scheme. */
export type ColorSchemePreference = 'system' | 'light' | 'dark';

/** The scheme a page shows: a preference with `system` replaced by what the system asks for. */
export type ResolvedColorScheme = 'light' | 'dark';

/** Every `ColorSchemePreference`, in the order a toggle cycles through them. */
export const COLOR_SCHEME_PREFERENCES: readonly ColorSchemePreference[] = ['system', 'light', 'dark'];

/** The `localStorage` key a saved preference is under unless a site names its own. */
export const DEFAULT_COLOR_SCHEME_STORAGE_KEY = 'rui-color-scheme';

/** The attribute that carries the saved preference unless a site names its own. */
export const DEFAULT_COLOR_SCHEME_ATTRIBUTE = 'data-color-scheme';

/** The class names that mark the resolved scheme unless a site names its own. */
export const DEFAULT_COLOR_SCHEME_CLASSES = { dark: 'dark', light: 'light' } as const;

/**
 * How the resolved scheme is marked on the target besides `color-scheme`, which is always set.
 *
 * @remarks
 * Radiant UI's theme colors read `color-scheme`, so a marker only serves markup that selects on something else: the
 * `.dark` and `.light` classes radiant-ui markup already uses, or an attribute such as `data-theme` that a Tailwind
 * `@custom-variant` points at. A site that needs more than that applies its own marker in the controller's `apply`.
 */
export type ColorSchemeMarkers = {
	/**
	 * The class names toggled for the resolved scheme. Defaults to `dark` and `light`; `false` writes none.
	 */
	classes?: { dark: string; light: string } | false;
	/** An attribute set to the resolved scheme (`light` or `dark`), such as `data-theme`. */
	attribute?: string;
};

/** The resolved scheme for `preference`, asking the system's answer only for `system`. */
export function resolveColorScheme(preference: ColorSchemePreference, systemDark: boolean): ResolvedColorScheme {
	if (preference === 'system') {
		return systemDark ? 'dark' : 'light';
	}
	return preference;
}

/**
 * The `color-scheme` value for `preference`: `light dark` for `system` lets the page follow the system, so a tab that
 * is already open follows a change of it with no script.
 */
export function colorSchemeValue(preference: ColorSchemePreference): string {
	return preference === 'system' ? 'light dark' : preference;
}

/** What `colorSchemeBootScript` reads and writes. */
export type ColorSchemeBootOptions = ColorSchemeMarkers & {
	/** The `localStorage` key of the saved preference. */
	storageKey?: string;
	/** The attribute that carries the preference. */
	preferenceAttribute?: string;
	/**
	 * A query parameter that overrides the saved preference for this page load, such as a shared link's `?mode=dark`.
	 * The saved value is not changed.
	 */
	queryKey?: string;
};

/**
 * The inline script that applies the saved color scheme before first paint, as a string for a blocking `<script>` in
 * `<head>`.
 *
 * @remarks
 * It does what `ColorSchemeController` does on `attach()`, with no import, so a page shows the right scheme before any
 * module loads: it reads the preference from `localStorage` (a value outside `system`, `light` and `dark`, or blocked
 * storage, is `system`), resolves `system` through `prefers-color-scheme`, then writes the preference attribute,
 * `color-scheme` and the markers on `<html>`. Run it before the body renders, and keep its options equal to the
 * controller's so the two agree. It cannot run a controller's `apply` function, nor target another element.
 * The script is written without whitespace because it sits inline in every page's `<head>`.
 *
 * @example
 * ```ts
 * // an Ecopages html template
 * dependencies: { scripts: [{ content: colorSchemeBootScript({ attribute: 'data-theme' }) }] }
 * ```
 */
export function colorSchemeBootScript(options: ColorSchemeBootOptions = {}): string {
	const {
		storageKey = DEFAULT_COLOR_SCHEME_STORAGE_KEY,
		preferenceAttribute = DEFAULT_COLOR_SCHEME_ATTRIBUTE,
		classes = DEFAULT_COLOR_SCHEME_CLASSES,
		attribute,
		queryKey,
	} = options;
	const literal = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
	const choices = literal(COLOR_SCHEME_PREFERENCES);
	const markers = [
		classes
			? `r.classList.toggle(${literal(classes.dark)},d);r.classList.toggle(${literal(classes.light)},!d);`
			: '',
		attribute ? `r.setAttribute(${literal(attribute)},d?'dark':'light');` : '',
	].join('');
	const override = queryKey ? `new URLSearchParams(location.search).get(${literal(queryKey)})` : 'null';
	return `(()=>{const c=${choices};let s=null;try{s=localStorage.getItem(${literal(storageKey)})}catch{}const o=${override};const p=c.includes(o)?o:c.includes(s)?s:'system';const d=p==='dark'||(p==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);const r=document.documentElement;r.setAttribute(${literal(preferenceAttribute)},p);r.style.colorScheme=p==='system'?'light dark':p;${markers}})();`;
}
