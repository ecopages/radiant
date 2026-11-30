import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, onEvent } from '@ecopages/radiant';
import { RuiCycleToggleElement, type RuiCycleToggleProps } from '@ecopages/radiant-ui/cycle-toggle';
import { createColorSchemeController } from '@ecopages/radiant-ui/controllers';
import { COLOR_SCHEME_PREFERENCES } from '@ecopages/radiant-ui/helpers';
import { DOCS_COLOR_SCHEME_OPTIONS } from '@/lib/color-scheme';

const THEME_TOGGLE_TAG = 'theme-toggle';

/**
 * @remarks
 * Saves `system` / `light` / `dark` and applies it to the page through `ColorSchemeController`, which also follows
 * `prefers-color-scheme` while `system` is selected and another tab's choice. The head boot script has already
 * applied the saved scheme, so this only keeps it in step.
 */
@customElement(THEME_TOGGLE_TAG)
export class ThemeToggle extends RuiCycleToggleElement {
	declare readonly [JSX_PROPS]?: ThemeToggleProps;

	private readonly scheme = createColorSchemeController(this, {
		...DOCS_COLOR_SCHEME_OPTIONS,
		onChange: ({ value }) => {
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
		this.value = this.scheme.get().value;
		this.resync();
	}

	@onEvent({ selector: THEME_TOGGLE_TAG, type: 'rui-change' })
	onCycleChange() {
		const mode = COLOR_SCHEME_PREFERENCES.find((preference) => preference === this.value);
		if (mode) {
			this.scheme.set(mode);
		}
	}
}

export type ThemeToggleProps = RuiCycleToggleProps & { id?: string };

declare global {
	interface HTMLElementTagNameMap {
		'theme-toggle': ThemeToggle;
	}
}
