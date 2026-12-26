import { isServer } from '@ecopages/radiant/is-server';
import { bindController, type Controller, type ControllerHost } from './controller';
import { IntersectionController } from './intersection-controller';
import { MutationController } from './mutation-controller';
import { isWithin } from './portal-controller';
import { ResizeController } from './resize-controller';

/** The element, height and callback of a `DeferredContentController`. */
export type DeferredContentControllerConfig = {
	/**
	 * The element the content goes in, which keeps its place. It must be a block, and a custom element is inline
	 * until a style says otherwise. Read on `attach()`; `null` attaches nothing.
	 */
	getTarget: () => HTMLElement | null;
	/** The height in px to keep before the content was ever built. */
	estimate: () => number;
	/** How far outside the view the content is built, as a `rootMargin`. Default `600px`. */
	margin?: string;
	/** A reason of the component to keep built content although it is far. Call `refresh()` when it ends. */
	shouldKeep?: () => boolean;
	/** Render the content on `true`, remove it on `false`. On `false` it is still in place and can be measured. */
	onChange: (built: boolean) => void;
};

const DEFAULT_MARGIN = '600px';

/**
 * Tells a component to build content shortly before it comes into view, and to remove it when it is far again.
 *
 * @experimental The API may change in any release.
 *
 * @remarks
 * Where the content is cheap to construct, try CSS `content-visibility: auto` with `contain-intrinsic-size` first:
 * it keeps all of the below. This is for content that costs to construct or to keep.
 *
 * The controller renders nothing. It starts unbuilt and calls `onChange(true)` once the target is within `margin`
 * of the view, where there is no `IntersectionObserver` at once. Far again, it calls `onChange(false)`, unless the
 * focus is inside the target, a press holds it, a popover inside it is open or `shouldKeep()` returns true. A
 * popover rendered elsewhere, such as one moved to `document.body`, is not seen, apart from focus in one that a
 * `PortalController` moved: answer for it in `shouldKeep` and call `refresh()` when it closes.
 * `margin` also applies inside scrolling ancestors where the browser supports `scrollMargin`; elsewhere content in
 * one is built only as it scrolls into view. Only vertical layouts are supported: the height alone is kept.
 *
 * While the content is not built, the target keeps the last height it had, or `estimate()`, by an inline
 * `min-height` and `box-sizing: border-box`. They are taken back once the target has content with a height, so
 * content that arrives late, such as a module loaded on demand, does not let it collapse. While content is being
 * built, mark what is not ready yet, such as a placeholder, with `aria-busy="true"`: the place is held as long as
 * the target is or contains such an element, and its height is not remembered. Content that is only positioned
 * absolutely or fixed, or only floated, has no height, so the reserved one stays.
 *
 * Content that is not built is not in the document: find in page, screen readers, printing, the Tab order and
 * links to an anchor inside it do not reach it. A server renders none of it, so the server output of the component
 * should be its unbuilt state. Keeping the same elements from one build to the next is the job of the component;
 * rendering anew loses what only the elements held, such as what was typed or how far something was scrolled.
 *
 * @example
 * ```ts
 * private readonly content = createDeferredContentController(this, {
 *   getTarget: () => this, // styled `display: block`
 *   estimate: () => 400,
 *   onChange: (built) => (this.built = built),
 * });
 * ```
 */
export class DeferredContentController implements Controller {
	private target: HTMLElement | null = null;
	private isBuilt = false;
	private isNear = false;
	private isReported = false;
	private isAskedFor = false;
	private isAwaitingLayout = false;
	private height = 0;
	private inline = { minHeight: '', boxSizing: '' };
	private layoutFrame = 0;
	private checkTimer: ReturnType<typeof setTimeout> | undefined;
	private readonly view: IntersectionController;
	private readonly resize: ResizeController;
	private readonly mutations: MutationController;

	constructor(private readonly config: DeferredContentControllerConfig) {
		const getTargets = () => [this.target];
		const margin = config.margin ?? DEFAULT_MARGIN;
		this.view = new IntersectionController({
			getTargets,
			getOptions: () => ({ rootMargin: margin, scrollMargin: margin }),
			onChange: (near) => {
				this.isReported = true;
				this.isNear = near;
				this.isAskedFor &&= !near;
				this.update();
			},
		});
		this.resize = new ResizeController({
			getTargets,
			onResize: () => {
				if (this.isAwaitingLayout) {
					this.checkLayout();
				} else if (this.isBuilt) {
					this.rememberHeight();
				}
			},
		});
		this.mutations = new MutationController({
			getTarget: () => this.target,
			options: { attributes: true, characterData: true, childList: true, subtree: true },
			onMutate: () => this.checkLayout(),
		});
	}

	/** Whether the last `onChange` asked for the content to be there. It stays true while the element is moved. */
	get built(): boolean {
		return this.isBuilt;
	}

	/** @remarks Attaching again with the same target changes nothing; with another it moves there. */
	attach(): void {
		if (isServer) {
			return;
		}
		const target = this.config.getTarget();
		if (target === this.target) {
			return;
		}
		this.destroy();
		if (!target) {
			return;
		}
		this.target = target;
		this.inline = { minHeight: target.style.minHeight, boxSizing: target.style.boxSizing };
		const isStillLoading = this.isBuilt && this.isAwaitingLayout;
		if (!this.isBuilt || isStillLoading) {
			this.holdPlace();
		}
		if (isStillLoading) {
			this.awaitLayout();
		}
		target.addEventListener('focusout', this.onRelease);
		target.addEventListener('toggle', this.onRelease, true);
		this.resize.attach();
		this.view.attach();
		this.update();
	}

	/**
	 * @remarks Calls no `onChange`: content that is built stays with the component, and stays built on `attach()`,
	 * which also keeps a `build()` that is still pending.
	 */
	destroy(): void {
		if (!this.target) {
			return;
		}
		this.target.removeEventListener('focusout', this.onRelease);
		this.target.removeEventListener('toggle', this.onRelease, true);
		this.stopAwaitingPress();
		clearTimeout(this.checkTimer);
		const wasAwaitingLayout = this.isAwaitingLayout;
		if (this.isBuilt && !wasAwaitingLayout) {
			this.rememberHeight();
		}
		this.stopAwaitingLayout();
		Object.assign(this.target.style, this.inline);
		this.isAwaitingLayout = wasAwaitingLayout;
		this.view.destroy();
		this.resize.destroy();
		this.target = null;
		this.isNear = false;
		this.isReported = false;
	}

	/**
	 * Builds content that is still far, for a component about to go there, such as before scrolling to it.
	 *
	 * @remarks
	 * It stays until it next goes out of range: far content that was asked for stays until it has been in range and
	 * left it. `onChange(true)` runs before this returns; wait for the component to render before reading the
	 * content. Called before `attach()`, it applies then.
	 */
	build(): void {
		this.isAskedFor = !this.isNear;
		this.update();
	}

	/** Reads `shouldKeep` and the other reasons to stay again, as after one of them ended. */
	refresh(): void {
		this.update();
	}

	private update(): void {
		const target = this.target;
		if (!target) {
			return;
		}
		const isWanted = this.isNear || this.isAskedFor || (this.isBuilt && this.isKept(target));
		if (isWanted === this.isBuilt) {
			return;
		}
		if (isWanted) {
			this.isBuilt = true;
			this.config.onChange(true);
			if (this.target && this.isBuilt) {
				this.awaitLayout();
			}
		} else if (this.isReported) {
			if (!this.isAwaitingLayout) {
				this.rememberHeight();
			}
			this.holdPlace();
			this.isBuilt = false;
			this.config.onChange(false);
		}
	}

	private isKept(target: HTMLElement): boolean {
		if (target.matches(':active')) {
			window.addEventListener('pointerup', this.onPressEnd, true);
			window.addEventListener('pointercancel', this.onPressEnd, true);
			return true;
		}
		const focused = (target.getRootNode() as Document | ShadowRoot).activeElement;
		return (
			(focused !== null && isWithin(target, focused)) ||
			target.matches(':popover-open') ||
			target.querySelector(':popover-open') !== null ||
			Boolean(this.config.shouldKeep?.())
		);
	}

	/** @remarks Looks after the event, when the focus, press or popover it ends is gone. */
	private readonly onRelease = (): void => {
		if (this.isBuilt && this.isReported && !this.isNear) {
			clearTimeout(this.checkTimer);
			this.checkTimer = setTimeout(() => this.update());
		}
	};

	private readonly onPressEnd = (): void => {
		this.stopAwaitingPress();
		this.onRelease();
	};

	private stopAwaitingPress(): void {
		window.removeEventListener('pointerup', this.onPressEnd, true);
		window.removeEventListener('pointercancel', this.onPressEnd, true);
	}

	private awaitLayout(): void {
		this.isAwaitingLayout = true;
		this.mutations.attach();
		this.checkLayout();
	}

	/** Gives the place back once the content is ready and has a height, looking on the next frame. */
	private checkLayout(): void {
		this.layoutFrame ||= requestAnimationFrame(() => {
			this.layoutFrame = 0;
			const target = this.target!;
			if (!isBusy(target) && hasHeight(target)) {
				this.releasePlace();
			}
		});
	}

	private stopAwaitingLayout(): void {
		cancelAnimationFrame(this.layoutFrame);
		this.layoutFrame = 0;
		this.isAwaitingLayout = false;
		this.mutations.destroy();
	}

	private rememberHeight(): void {
		if (this.target && !isBusy(this.target)) {
			this.height = this.target.offsetHeight || this.height;
		}
	}

	private holdPlace(): void {
		this.stopAwaitingLayout();
		const { style } = this.target!;
		style.boxSizing = 'border-box';
		style.minHeight = `${this.height || this.config.estimate()}px`;
	}

	private releasePlace(): void {
		this.stopAwaitingLayout();
		Object.assign(this.target!.style, this.inline);
		if (this.isBuilt) {
			this.rememberHeight();
		}
	}
}

function isBusy(target: HTMLElement): boolean {
	return target.matches('[aria-busy="true"]') || target.querySelector('[aria-busy="true"]') !== null;
}

/**
 * Whether anything in `parent` would give it a height, whatever height it has itself.
 *
 * @remarks An element with `display: contents` has no box, so its children are asked. Out of flow ones add none.
 */
function hasHeight(parent: Node): boolean {
	return [...parent.childNodes].some((node) => {
		if (node instanceof Element) {
			const { display, position, float } = getComputedStyle(node);
			if (display === 'contents') {
				return hasHeight(node);
			}
			if (position === 'absolute' || position === 'fixed' || float !== 'none') {
				return false;
			}
		}
		const range = document.createRange();
		range.selectNode(node);
		return range.getBoundingClientRect().height > 0;
	});
}

/**
 * Creates a `DeferredContentController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @experimental The API may change in any release.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly content = createDeferredContentController(this, {
 *   getTarget: () => this, // styled `display: block`
 *   estimate: () => 400,
 *   onChange: (built) => (this.built = built),
 * });
 * ```
 */
export function createDeferredContentController(
	host: ControllerHost,
	config: DeferredContentControllerConfig,
): DeferredContentController {
	return bindController(host, new DeferredContentController(config));
}
