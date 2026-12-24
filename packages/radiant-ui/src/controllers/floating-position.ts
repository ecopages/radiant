import { DEFAULT_VIEWPORT_PADDING, computeFloatingPosition, toPhysicalPlacement } from './floating-geometry';
import { isRtl } from './direction';
import { EventListenerController } from './event-listener-controller';
import { ResizeController } from './resize-controller';
import type { RuiPhysicalPlacement, RuiPlacement } from './placement';

const matchAnchorWidthStylesApplied = new WeakMap<HTMLElement, true>();

function clearMatchAnchorWidthStyles(floating: HTMLElement): void {
	if (!matchAnchorWidthStylesApplied.has(floating)) {
		return;
	}

	floating.style.width = '';
	floating.style.minWidth = '';
	floating.style.maxWidth = '';
	floating.style.boxSizing = '';
	matchAnchorWidthStylesApplied.delete(floating);
}

const CONTAINING_BLOCK_WILL_CHANGE = /transform|perspective|filter|contain/;
const CONTAINING_BLOCK_CONTAIN = /layout|paint|strict|content/;

/** Where `position: fixed` coordinates start inside an ancestor that acts as their containing block, and at what scale. */
type FixedOrigin = { left: number; top: number; scale: number };

const VIEWPORT_ORIGIN: FixedOrigin = { left: 0, top: 0, scale: 1 };

function createsFixedContainingBlock(style: CSSStyleDeclaration): boolean {
	return (
		style.transform !== 'none' ||
		style.translate !== 'none' ||
		style.rotate !== 'none' ||
		style.scale !== 'none' ||
		style.perspective !== 'none' ||
		style.filter !== 'none' ||
		style.backdropFilter !== 'none' ||
		CONTAINING_BLOCK_CONTAIN.test(style.contain) ||
		CONTAINING_BLOCK_WILL_CHANGE.test(style.willChange)
	);
}

/**
 * Where the `left` and `top` of a `position: fixed` floating element start, and the scale they are drawn at.
 *
 * @remarks
 * A fixed element is placed against the viewport unless an ancestor has a `transform`, `filter`, `perspective`,
 * `contain` or `will-change` of those, which becomes its containing block. A popup portaled into a modal surface
 * that is centred with `transform`, or into `rui-dialog`'s surface while its enter transition still scales it, then
 * lands offset by the surface's own position. The nearest such ancestor's padding box and scale are measured so
 * viewport coordinates can be converted. `body` is taken as the viewport.
 */
function fixedOrigin(floating: HTMLElement): FixedOrigin {
	for (let node = floating.parentElement; node && node !== document.body; node = node.parentElement) {
		if (createsFixedContainingBlock(getComputedStyle(node))) {
			const rect = node.getBoundingClientRect();
			const scale = node.offsetWidth === 0 ? 1 : rect.width / node.offsetWidth;
			return { left: rect.left + node.clientLeft * scale, top: rect.top + node.clientTop * scale, scale };
		}
	}
	return VIEWPORT_ORIGIN;
}

/**
 * Whether any part of the anchor shows inside the viewport and inside every ancestor that clips its overflow.
 *
 * @remarks Edges are inclusive, so a zero-size anchor inside the visible area counts as shown. `body` is taken as the
 * viewport, as in `fixedOrigin`, so a scroll lock that sets its `overflow` does not hide every surface.
 */
function isAnchorShown(anchor: HTMLElement, rect: DOMRect): boolean {
	let top = Math.max(rect.top, 0);
	let left = Math.max(rect.left, 0);
	let bottom = Math.min(rect.bottom, window.innerHeight);
	let right = Math.min(rect.right, window.innerWidth);
	for (
		let node = anchor.parentElement;
		node && node !== document.body && top <= bottom && left <= right;
		node = node.parentElement
	) {
		const style = getComputedStyle(node);
		if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
		const box = node.getBoundingClientRect();
		top = Math.max(top, box.top);
		left = Math.max(left, box.left);
		bottom = Math.min(bottom, box.bottom);
		right = Math.min(right, box.right);
	}
	return top <= bottom && left <= right;
}

/**
 * A spot in an element that a surface opens at, such as where a pointer pressed.
 *
 * @remarks `x` and `y` are pixels from the element's top left corner, so the surface follows the element on scroll.
 */
export type FloatingPoint = { element: HTMLElement; x: number; y: number };

/** What a floating surface is placed against: an element, or a point in one. */
export type FloatingAnchor = HTMLElement | FloatingPoint;

/** The element of an anchor: itself, or the one its point is in. */
export function getAnchorElement(anchor: FloatingAnchor): HTMLElement {
	return anchor instanceof HTMLElement ? anchor : anchor.element;
}

function getAnchorRect(anchor: FloatingAnchor): DOMRect {
	if (anchor instanceof HTMLElement) return anchor.getBoundingClientRect();
	const { left, top } = anchor.element.getBoundingClientRect();
	return new DOMRect(left + anchor.x, top + anchor.y, 0, 0);
}

/**
 * Applies fixed coords to a floating element.
 *
 * @remarks Coordinates are corrected for an ancestor that acts as the containing block of fixed elements; see `fixedOrigin`.
 *
 * Measuring below forces the style update that captures the enter transition's starting values, so a
 * surface that has never been positioned gets the requested `data-placement` first. The origin and shift the
 * enter transition starts from then face the anchor; the resolved placement overwrites it after a flip.
 *
 * An `inline-start` or `inline-end` side, and a `-start` or `-end` alignment on `top` or `bottom`, resolve against
 * the anchor's direction (`isRtl`); `data-placement` and the return value name the physical placement, so the
 * enter transition's origin faces the edge the surface is aligned with.
 *
 * While the anchor is scrolled out of view, or clipped by an ancestor's overflow, the surface stays open but gets
 * `visibility: hidden` and `data-anchor-hidden`, so it does not stay pinned to the viewport edge apart from its anchor.
 * It shows again on the next update with the anchor in view.
 */
export function applyFloatingPosition(
	anchor: FloatingAnchor,
	floating: HTMLElement,
	placement: RuiPlacement,
	gap: number,
	options: { matchAnchorWidth?: boolean } = {},
): RuiPhysicalPlacement {
	const matchAnchorWidth = options.matchAnchorWidth === true;
	const anchorElement = getAnchorElement(anchor);
	const direction = isRtl(anchorElement) ? 'rtl' : 'ltr';
	if (!floating.hasAttribute('data-placement')) {
		floating.setAttribute('data-placement', toPhysicalPlacement(placement, direction));
	}
	const origin = fixedOrigin(floating);
	const anchorWidth = anchorElement.offsetWidth;
	const size = {
		width: (matchAnchorWidth ? anchorWidth : floating.offsetWidth) * origin.scale,
		height: floating.offsetHeight * origin.scale,
	};

	if (matchAnchorWidth) {
		floating.style.width = `${anchorWidth}px`;
		floating.style.minWidth = `${anchorWidth}px`;
		floating.style.maxWidth = `${anchorWidth}px`;
		floating.style.boxSizing = 'border-box';
		matchAnchorWidthStylesApplied.set(floating, true);
	} else {
		clearMatchAnchorWidthStyles(floating);
	}

	const anchorRect = getAnchorRect(anchor);
	const anchorShown = isAnchorShown(anchorElement, anchorRect);
	const { coords, placement: resolved } = computeFloatingPosition(
		anchorRect,
		size,
		placement,
		gap,
		{ width: window.innerWidth, height: window.innerHeight, padding: DEFAULT_VIEWPORT_PADDING },
		direction,
	);
	Object.assign(floating.style, {
		position: 'fixed',
		left: `${(coords.x - origin.left) / origin.scale}px`,
		top: `${(coords.y - origin.top) / origin.scale}px`,
		right: 'auto',
		bottom: 'auto',
		visibility: anchorShown ? 'visible' : 'hidden',
	});
	floating.toggleAttribute('data-anchor-hidden', !anchorShown);
	floating.setAttribute('data-placement', resolved);
	return resolved;
}

/** What `attachFloating` needs: the anchor and floating elements, the placement and the gap. */
export type AttachFloatingOptions = {
	anchor: FloatingAnchor;
	floating: HTMLElement;
	getPlacement: () => RuiPlacement;
	gap: number;
	matchAnchorWidth?: boolean;
};

/**
 * Positions on attach and keeps the floating element updated on scroll/resize.
 *
 * @returns Cleanup that removes listeners and observers.
 */
export function attachFloating({
	anchor,
	floating,
	getPlacement,
	gap,
	matchAnchorWidth,
}: AttachFloatingOptions): () => void {
	const update = (): void => {
		if (floating.hidden) return;
		applyFloatingPosition(anchor, floating, getPlacement(), gap, { matchAnchorWidth });
	};

	update();

	const controllers = [
		new EventListenerController({ getTarget: () => window, type: 'resize', listener: update }),
		new EventListenerController({
			getTarget: () => window,
			type: 'scroll',
			listener: update,
			options: { capture: true },
		}),
		new ResizeController({ getTargets: () => [getAnchorElement(anchor), floating], onResize: update }),
		new EventListenerController({
			getTarget: () => window,
			type: ['transitionend', 'transitioncancel'],
			listener: (event) => {
				if (event.target instanceof Node && event.target.contains(floating)) update();
			},
			options: { capture: true },
		}),
	];
	for (const controller of controllers) {
		controller.attach();
	}

	return () => {
		for (const controller of controllers) {
			controller.destroy();
		}
	};
}
