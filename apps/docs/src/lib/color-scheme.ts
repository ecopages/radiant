/**
 * The color scheme preference as the docs save and apply it, shared by the head boot script and the theme toggle's
 * `ColorSchemeController` so both write the same storage key, attribute and markers. `data-theme` is what Tailwind's
 * `dark` variant selects on.
 */
export const DOCS_COLOR_SCHEME_OPTIONS = {
	storageKey: 'theme',
	attribute: 'data-theme',
} as const;
