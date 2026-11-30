import { bindController, type Controller, type ControllerHost } from './controller';
import { EventListenerController } from './event-listener-controller';
import { MutationController } from './mutation-controller';

/**
 * What changed a preference: a visitor's choice, a restore from somewhere other than storage (a shared link), another
 * tab saving a new value, or another controller on this page writing one to the same target.
 */
export type PreferenceChangeReason = 'user' | 'restore' | 'storage' | 'page';

/** A pending change of a preference, offered to `onChange` before it is applied. */
export type PreferenceChange<V extends string> = {
	value: V;
	previous: V;
	reason: PreferenceChangeReason;
};

/** The options of `PreferenceController.set()`. */
export type PreferenceSetOptions = {
	/** What caused the change. Defaults to `user`. */
	reason?: PreferenceChangeReason;
	/** Saves the value under the storage key. Defaults to `true`; `false` applies it for this page only. */
	save?: boolean;
};

/** The list of values, storage, target and callbacks of a `PreferenceController`. */
export type PreferenceControllerConfig<V extends string> = {
	/** Every value the preference can take. A saved value outside the list is replaced by `defaultValue`. */
	values: readonly V[];
	/** The value when nothing is saved, or what is saved is not in `values`. */
	defaultValue: V;
	/** The `localStorage` key the value is saved under. */
	storageKey: string;
	/** The attribute the value is written to on the target, such as `data-color-scheme`. */
	attribute: string;
	/** The element that carries the attribute, resolved on every `attach()`. Defaults to `document.documentElement`. */
	getTarget?: () => HTMLElement | null;
	/**
	 * Called with a pending change before it is applied, from `set()`, from another tab's save and from another
	 * controller on this page. Return `false` to keep the current value.
	 */
	onChange?: (change: PreferenceChange<V>) => void | false;
	/** Called with the value after it is written to the target, on `attach()` and after every accepted change. */
	onApply?: (value: V, target: HTMLElement) => void;
};

/**
 * One value from a fixed list, saved across visits and written as an attribute on an element.
 *
 * @remarks
 * `attach()` reads the saved value and writes the attribute, so a page that ran a boot script first loses nothing. The
 * value is saved under `storageKey` and kept in step across tabs through the `storage` event. Controllers on one page
 * that share a target and attribute, such as a toggle in the header and another in a drawer, keep in step through the
 * attribute: a known value another one writes there is adopted, and one outside the list is ignored. Blocked storage (a
 * private window, a disabled setting) is not an error: the value is kept in memory for this page and not saved.
 *
 * The attribute and the saved value belong to the document, not the controller, so `destroy()` stops listening and
 * leaves both in place; a disconnected toggle does not reset the page. Calling `set()` before `attach()` or after
 * `destroy()` does nothing. For the choice between light and dark, use `ColorSchemeController`, which is built on this.
 *
 * @example
 * ```ts
 * const density = new PreferenceController({
 *   values: ['compact', 'comfortable'],
 *   defaultValue: 'comfortable',
 *   storageKey: 'density',
 *   attribute: 'data-density',
 * });
 * density.attach();
 * density.set('compact'); // data-density="compact", saved
 * ```
 */
export class PreferenceController<V extends string> implements Controller {
	private value: V;
	private target: HTMLElement | null = null;
	private listener: EventListenerController<Window, 'storage'> | null = null;
	private observer: MutationController | null = null;

	constructor(private readonly config: PreferenceControllerConfig<V>) {
		this.value = config.defaultValue;
	}

	attach(): void {
		if (this.target) {
			return;
		}
		const target = this.config.getTarget?.() ?? document.documentElement;
		this.target = target;
		this.value = this.parse(readSaved(this.config.storageKey));
		this.listener = new EventListenerController<Window, 'storage'>({
			getTarget: () => window,
			type: 'storage',
			listener: (event) => {
				if (
					event.storageArea === localStorage &&
					(event.key === this.config.storageKey || event.key === null)
				) {
					this.change(this.parse(readSaved(this.config.storageKey)), { reason: 'storage', save: false });
				}
			},
		});
		this.listener.attach();
		this.write(target);
		this.observer = new MutationController({
			getTarget: () => target,
			options: { attributes: true, attributeFilter: [this.config.attribute] },
			onMutate: () => {
				const written = this.config.values.find(
					(value) => value === target.getAttribute(this.config.attribute),
				);
				if (written) {
					this.change(written, { reason: 'page', save: false });
				}
			},
		});
		this.observer.attach();
	}

	destroy(): void {
		this.listener?.destroy();
		this.listener = null;
		this.observer?.destroy();
		this.observer = null;
		this.target = null;
	}

	/** The current value, which is `defaultValue` before `attach()`. */
	get(): V {
		return this.value;
	}

	/**
	 * Applies `value`, saves it, and offers the change to `onChange` first. Does nothing when `value` is the current
	 * one, when `onChange` returns `false`, or when the controller is not attached.
	 *
	 * @returns Whether the value changed.
	 */
	set(value: V, options: PreferenceSetOptions = {}): boolean {
		return this.change(value, options);
	}

	private change(value: V, { reason = 'user', save = true }: PreferenceSetOptions): boolean {
		if (!this.target || value === this.value) {
			return false;
		}
		if (this.config.onChange?.({ value, previous: this.value, reason }) === false) {
			return false;
		}
		this.value = value;
		if (save) {
			writeSaved(this.config.storageKey, value);
		}
		this.write(this.target);
		return true;
	}

	private write(target: HTMLElement): void {
		target.setAttribute(this.config.attribute, this.value);
		this.config.onApply?.(this.value, target);
	}

	/** A value from storage, or the default when it is absent or not in the list. */
	private parse(saved: string | null): V {
		return this.config.values.find((value) => value === saved) ?? this.config.defaultValue;
	}
}

/**
 * @remarks
 * Reading `localStorage` throws when storage is blocked, and so does writing a full one. Both are the same state to
 * the caller: nothing is saved, and the value lives in memory.
 */
function readSaved(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function writeSaved(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		return;
	}
}

/**
 * Creates a `PreferenceController` that attaches when `host` connects and detaches when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * this.density = createPreferenceController(this, {
 *   values: ['compact', 'comfortable'],
 *   defaultValue: 'comfortable',
 *   storageKey: 'density',
 *   attribute: 'data-density',
 * });
 * ```
 */
export function createPreferenceController<V extends string>(
	host: ControllerHost,
	config: PreferenceControllerConfig<V>,
): PreferenceController<V> {
	return bindController(host, new PreferenceController(config));
}
