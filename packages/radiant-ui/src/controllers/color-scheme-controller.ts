import {
	COLOR_SCHEME_PREFERENCES,
	DEFAULT_COLOR_SCHEME_ATTRIBUTE,
	DEFAULT_COLOR_SCHEME_CLASSES,
	DEFAULT_COLOR_SCHEME_STORAGE_KEY,
	colorSchemeValue,
	resolveColorScheme,
	type ColorSchemeMarkers,
	type ColorSchemePreference,
	type ResolvedColorScheme,
} from '@/lib/color-scheme';
import { bindController, type Controller, type ControllerHost } from './controller';
import { EventListenerController } from './event-listener-controller';
import { PreferenceController, type PreferenceChange, type PreferenceSetOptions } from './preference-controller';

const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

/** What the page shows and why: the saved choice, what the system asks for, and the scheme that wins. */
export type ColorSchemeState = {
	value: ColorSchemePreference;
	system: ResolvedColorScheme;
	resolved: ResolvedColorScheme;
};

/** The storage, target, markers and callbacks of a `ColorSchemeController`. */
export type ColorSchemeControllerConfig = ColorSchemeMarkers & {
	/** The `localStorage` key of the saved preference. Defaults to `rui-color-scheme`. */
	storageKey?: string;
	/** The attribute that carries the preference (`system`, `light` or `dark`). Defaults to `data-color-scheme`. */
	preferenceAttribute?: string;
	/** The element the scheme is written to, resolved on every `attach()`. Defaults to `document.documentElement`. */
	getTarget?: () => HTMLElement | null;
	/**
	 * Applies a marker of the site's own, after `color-scheme` and the `classes` and `attribute` markers are written.
	 * Called on `attach()`, after every accepted change, and when the system scheme changes while `system` is chosen.
	 */
	apply?: (resolved: ResolvedColorScheme, target: HTMLElement) => void;
	/**
	 * Called with a pending change of the preference before it is applied, from `set()` and from another tab's save.
	 * Return `false` to keep the current one.
	 */
	onChange?: (change: PreferenceChange<ColorSchemePreference>) => void | false;
};

/**
 * Saves the visitor's choice of `system`, `light` or `dark`, and applies it to the page.
 *
 * @remarks
 * Radiant UI's theme colors switch on `color-scheme`, so applying a choice sets `color-scheme` on the target:
 * `light dark` for `system`, which lets the page follow the system, otherwise `light` or `dark`. It also toggles the
 * `.dark` and `.light` classes radiant-ui markup already uses. A site with its own convention changes the marker:
 * `classes` names other classes or turns them off, `attribute` sets an attribute such as `data-theme` to the resolved
 * scheme, and `apply(resolved, target)` runs any code. The chosen preference is also written as an attribute
 * (`data-color-scheme` by default) and saved across visits and tabs; see `PreferenceController`.
 *
 * While `system` is chosen the page follows the system: the classes, the attribute and `apply` are updated when
 * `prefers-color-scheme` changes. Pair it with `colorSchemeBootScript` in `<head>` so the saved scheme applies before
 * first paint, with the same options. The boot script's `queryKey` has no counterpart here: a link's override shows
 * for the visit through `set(value, { reason: 'restore', save: false })`, since `attach()` rewrites the page from the
 * saved value.
 *
 * @example
 * ```ts
 * const scheme = new ColorSchemeController({ attribute: 'data-theme' });
 * scheme.attach();
 * scheme.set('dark'); // color-scheme: dark, class="dark", data-theme="dark", saved
 * scheme.get(); // { value: 'dark', system: 'light', resolved: 'dark' }
 * ```
 */
export class ColorSchemeController implements Controller {
	private readonly preference: PreferenceController<ColorSchemePreference>;
	private systemQuery: MediaQueryList | null = null;
	private systemListener: EventListenerController<MediaQueryList, 'change'> | null = null;
	private target: HTMLElement | null = null;

	constructor(private readonly config: ColorSchemeControllerConfig = {}) {
		this.preference = new PreferenceController({
			values: COLOR_SCHEME_PREFERENCES,
			defaultValue: 'system',
			storageKey: config.storageKey ?? DEFAULT_COLOR_SCHEME_STORAGE_KEY,
			attribute: config.preferenceAttribute ?? DEFAULT_COLOR_SCHEME_ATTRIBUTE,
			getTarget: config.getTarget,
			onChange: config.onChange,
			onApply: (_value, target) => {
				this.target = target;
				this.apply(target);
			},
		});
	}

	attach(): void {
		if (this.systemListener) {
			return;
		}
		this.systemQuery = matchMedia(SYSTEM_DARK_QUERY);
		this.systemListener = new EventListenerController<MediaQueryList, 'change'>({
			getTarget: () => this.systemQuery,
			type: 'change',
			listener: () => {
				if (this.target && this.preference.get() === 'system') {
					this.apply(this.target);
				}
			},
		});
		this.systemListener.attach();
		this.preference.attach();
	}

	destroy(): void {
		this.systemListener?.destroy();
		this.systemListener = null;
		this.systemQuery = null;
		this.preference.destroy();
		this.target = null;
	}

	/** The saved choice, the system scheme and the scheme that wins; `system` is the choice before `attach()`. */
	get(): ColorSchemeState {
		const value = this.preference.get();
		const system = this.systemScheme();
		return { value, system, resolved: resolveColorScheme(value, system === 'dark') };
	}

	/**
	 * Applies `value`, saves it, and offers the change to `onChange` first. Does nothing when `value` is the current
	 * choice, when `onChange` returns `false`, or when the controller is not attached.
	 *
	 * @returns Whether the choice changed.
	 */
	set(value: ColorSchemePreference, options?: PreferenceSetOptions): boolean {
		return this.preference.set(value, options);
	}

	private systemScheme(): ResolvedColorScheme {
		return (this.systemQuery ?? matchMedia(SYSTEM_DARK_QUERY)).matches ? 'dark' : 'light';
	}

	private apply(target: HTMLElement): void {
		const { value, resolved } = this.get();
		const { classes = DEFAULT_COLOR_SCHEME_CLASSES, attribute, apply } = this.config;
		target.style.colorScheme = colorSchemeValue(value);
		if (classes) {
			target.classList.toggle(classes.dark, resolved === 'dark');
			target.classList.toggle(classes.light, resolved === 'light');
		}
		if (attribute) {
			target.setAttribute(attribute, resolved);
		}
		apply?.(resolved, target);
	}
}

/**
 * Creates a `ColorSchemeController` that attaches when `host` connects and detaches when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * this.scheme = createColorSchemeController(this, {
 *   attribute: 'data-theme',
 *   onChange: ({ value }) => (this.value = value),
 * });
 * ```
 */
export function createColorSchemeController(
	host: ControllerHost,
	config?: ColorSchemeControllerConfig,
): ColorSchemeController {
	return bindController(host, new ColorSchemeController(config));
}
