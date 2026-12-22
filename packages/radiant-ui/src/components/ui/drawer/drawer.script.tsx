import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onUpdated, prop } from '@ecopages/radiant';
import { isRtl } from '../../../controllers/direction';
import { createVelocityTracker } from '../../../controllers/momentum';
import {
	createPointerDragController,
	type PointerDragController,
	type PointerDragInfo,
} from '../../../controllers/pointer-drag-controller';
import { ModalHostElement, type ModalCloseDetail } from '../shared/modal-host';

export type RuiDrawerSide = 'left' | 'right' | 'top' | 'bottom';

export type RuiDrawerProps = {
	/** Whether the drawer is open. Default: `false`. */
	open?: boolean;
	/**
	 * The edge the drawer opens from. `left` is the inline start and `right` the inline end, so they swap in a
	 * right-to-left layout. Default: `right`.
	 */
	side?: RuiDrawerSide;
	/** Accessible name when there is no visible title. */
	label?: string;
	/**
	 * Shows the open drawer in the browser's top layer, so no ancestor confines or clips it. Read when it opens.
	 * Popups that other libraries add to `document.body` are then painted behind it. Default: `false`.
	 */
	topLayer?: boolean;
};

export type RuiDrawerCloseDetail = ModalCloseDetail<'drag'>;

export const DRAWER_DEFAULT_SIDE: RuiDrawerSide = 'right';

const DRAG_PROPERTY = '--rui-drawer-drag';
/** The part of the drawer's size a drag has to cover to close it. */
const DISMISS_DISTANCE = 0.4;
/** The speed in pixels per ms that settles a drag by its direction, whatever the distance. */
const FLICK_SPEED = 0.5;

/**
 * `<rui-drawer>` — a modal panel that slides in from an edge of the viewport.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiDrawer` view helpers which stamp the same targets.
 *
 * Implements the WAI-ARIA APG Dialog (Modal) pattern. Focus moves in and stays in, the page behind is inert and does
 * not scroll, and focus returns to where it was on close.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — wrapper of the backdrop and the panel. Host toggles `hidden`, sets `data-side`, and sets
 *   `data-dragging` during a drag.
 * - `[data-ref="backdrop"]` — scrim behind the panel. Click dismisses (`rui-close` reason `backdrop`).
 * - `[data-ref="dialog"]` — modal panel. Host sets `aria-labelledby`, `aria-label` and `aria-describedby`,
 *   and `--rui-drawer-drag`, the distance of a drag.
 *   The view seeds `role="dialog"`, `aria-modal="true"`, and `tabIndex="-1"`.
 *
 * Host-owned on `<rui-drawer>`: `popover`, while `top-layer` or a modal below it puts the drawer in the top layer.
 *
 * Optional:
 * - `[data-dialog-title]` — visible name. Host assigns `id` and wires `aria-labelledby` when text is present.
 * - `[data-dialog-body]` — supplementary description. Host assigns `id` and wires `aria-describedby`.
 * - `[data-dialog-close]` — dismiss control. Click emits `rui-close` with reason `dismiss`.
 * - `[data-ref="drag-handle"]` — where a drag starts. A drag toward the edge closes the drawer (reason `drag`).
 *
 * Provide either `[data-dialog-title]` with text or the `label` attribute for an accessible name.
 *
 * Nested hosts: a `rui-dialog` or another `rui-drawer` may sit inside the panel; Escape, the backdrop and the close
 * controls act on the inner one first.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 *
 * @element rui-drawer
 * @attr {boolean} open - Whether the drawer is open. Default: `false`.
 * @attr {('left'|'right'|'top'|'bottom')} side - The edge the drawer opens from. Default: `right`.
 * @attr {string} label - Accessible name when there is no visible title.
 * @attr {boolean} top-layer - Shows the open drawer in the browser's top layer; read when it opens. Default: `false`.
 * @fires rui-close - Emitted when the user closes the drawer; `detail.reason` is `escape`, `backdrop`, `dismiss` or `drag`.
 *
 * @cssprop --rui-drawer-size - Width of a `left` or `right` drawer. Default: `24rem`, at most 85% of the viewport.
 * @cssprop --rui-drawer-max-height - Largest height of a `top` or `bottom` drawer. Default: `85dvh`.
 * @cssprop --rui-drawer-padding - Panel padding. Default: `--space-inset`.
 * @cssprop --rui-drawer-radius - Radius of the corners away from the edge. Default: `--radius-container`.
 * @cssprop --rui-drawer-surface - Panel fill. Default: `--background`.
 * @cssprop --rui-drawer-shadow - Panel shadow. Default: `--shadow-modal`.
 *
 * @remarks
 * A drag is off when the user asks for reduced motion; the other ways to close stay.
 *
 * It renders in place, so an ancestor with `transform`, `filter` or `contain` confines it and its backdrop unless
 * `top-layer` is set.
 */
@customElement('rui-drawer')
export class RuiDrawer extends ModalHostElement<'drag'> {
	declare readonly [JSX_PROPS]?: RuiDrawerProps;

	@prop({ type: String, reflect: true, defaultValue: DRAWER_DEFAULT_SIDE })
	@bindTo({ ref: 'root', attr: 'data-side' })
	side: RuiDrawerSide;

	private readonly speed = createVelocityTracker();
	private readonly drag: PointerDragController;

	constructor() {
		super();
		this.drag = createPointerDragController(this, {
			getTarget: (): HTMLElement => this,
			getHandle: () => this.dragHandle(),
			canStart: () => this.open && !matchMedia('(prefers-reduced-motion: reduce)').matches,
			onStart: (info) => {
				info.event.preventDefault();
				this.speed.reset();
				this.speed.add(info.event.timeStamp, 0);
				this.rootTarget?.setAttribute('data-dragging', '');
			},
			onMove: (info) => {
				const travel = this.travel(info);
				this.speed.add(info.event.timeStamp, travel);
				this.dialogTarget?.style.setProperty(DRAG_PROPERTY, `${Math.max(0, travel)}px`);
			},
			onEnd: (info) => {
				const closes = info.reason === 'release' && this.dragCloses(info);
				this.rootTarget?.removeAttribute('data-dragging');
				this.dialogTarget?.style.removeProperty(DRAG_PROPERTY);
				if (closes) {
					this.dismiss('drag');
				}
			},
		});
	}

	@onUpdated('open')
	onOpenUpdated(): void {
		if (!this.open) {
			this.cancelDrag();
		}
	}

	/** @remarks Cancels before the close event, whose listener may open the drawer again at once. */
	protected override dismiss(reason: ModalCloseDetail<'drag'>['reason']): void {
		this.cancelDrag();
		super.dismiss(reason);
	}

	/** Ends a drag the drawer closes under, so its release cannot close a later opening. */
	private cancelDrag(): void {
		if (this.rootTarget?.hasAttribute('data-dragging')) {
			this.drag.destroy();
			this.drag.attach();
		}
	}

	private dragHandle(): HTMLElement | null {
		return this.ownElement('[data-ref="drag-handle"]');
	}

	/** How far the pointer moved toward the drawer's edge; negative when it moved away from it. */
	private travel({ dx, dy }: PointerDragInfo): number {
		if (this.side === 'top' || this.side === 'bottom') {
			return this.side === 'bottom' ? dy : -dy;
		}
		return (this.side === 'right') !== isRtl(this) ? dx : -dx;
	}

	private dragCloses(info: PointerDragInfo): boolean {
		const speed = this.speed.velocity(info.event.timeStamp);
		if (Math.abs(speed) >= FLICK_SPEED) {
			return speed > 0;
		}
		const vertical = this.side === 'top' || this.side === 'bottom';
		const size = vertical ? this.dialogTarget?.offsetHeight : this.dialogTarget?.offsetWidth;
		return size !== undefined && this.travel(info) >= size * DISMISS_DISTANCE;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-drawer': RuiDrawer;
	}
}
