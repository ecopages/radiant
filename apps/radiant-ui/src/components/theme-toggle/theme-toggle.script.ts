import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, onEvent } from '@ecopages/radiant';
import { RuiCycleToggleElement, type RuiCycleToggleProps } from '@ecopages/radiant-ui/cycle-toggle';
import { createColorSchemeController } from '@ecopages/radiant-ui/controllers';
import { COLOR_SCHEME_PREFERENCES } from '@ecopages/radiant-ui/helpers';
import { DOCS_COLOR_SCHEME_OPTIONS, readDocsThemeModeOverride, writeDocsThemeMode } from '@/lib/docs-theme-preview';

const THEME_TOGGLE_TAG = 'theme-toggle';

/**
 * @remarks
 * Saves `system` / `light` / `dark` and applies it to the page through `ColorSchemeController`, which also follows
 * `prefers-color-scheme` while `system` is selected and another tab's choice. The head boot script has already
 * applied the saved scheme, so this only keeps it in step. A shared link's `?rui-mode` shows for the visit without
 * replacing what the visitor saved.
 */
@customElement(THEME_TOGGLE_TAG)
export class ThemeToggle extends RuiCycleToggleElement {
	declare readonly [JSX_PROPS]?: ThemeToggleProps;

	/** Whether the page shows the mode a shared link asked for, which holds until the visitor chooses one. */
	private showsSharedLinkMode = false;

	private readonly scheme = createColorSchemeController(this, {
		...DOCS_COLOR_SCHEME_OPTIONS,
		onChange: ({ value, reason }) => {
			if (reason === 'storage' && this.showsSharedLinkMode) {
				return false;
			}
			this.value = value;
			this.resync();
		},
	});

	/**
	 * @remarks
	 * First-connect attribute catch-up is deferred to a microtask. Applying the
	 * stored preference synchronously would run first, then catch-up would
	 * overwrite `value` with the SSR attribute.
	 */
	protected override onConnected(): void {
		const override = readDocsThemeModeOverride();
		this.showsSharedLinkMode = override !== undefined;
		if (override) {
			this.scheme.set(override, { reason: 'restore', save: false });
		}
		this.value = this.scheme.get().value;
		this.resync();
	}

	@onEvent({ selector: THEME_TOGGLE_TAG, type: 'rui-change' })
	onCycleChange() {
		const mode = COLOR_SCHEME_PREFERENCES.find((preference) => preference === this.value);
		if (mode) {
			this.showsSharedLinkMode = false;
			this.scheme.set(mode);
			writeDocsThemeMode(mode);
		}
	}
}

export type ThemeToggleProps = RuiCycleToggleProps & { id?: string };

declare global {
	interface HTMLElementTagNameMap {
		'theme-toggle': ThemeToggle;
	}
}
