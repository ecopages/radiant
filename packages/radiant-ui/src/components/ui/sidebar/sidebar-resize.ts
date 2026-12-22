import type { ControllerHost } from '../../../controllers/controller';
import { isRtl, logicalArrowKey } from '../../../controllers/direction';
import { createPointerDragController } from '../../../controllers/pointer-drag-controller';
import { emitDragEnd, emitDragStart } from '@/lib/drag-events';
import type { RuiSidebarSide } from './sidebar.script';

const KEYBOARD_STEP = 8;
const KEYBOARD_STEP_LARGE = 32;

/** The sidebar a resize handle belongs to. */
export type ResizableSidebar = HTMLElement &
	ControllerHost & {
		readonly side: RuiSidebarSide;
		readonly minWidth: number;
		readonly maxWidth: number;
	};

export type SidebarResizeConfig = {
	getHandle: () => HTMLElement | null;
	/** Read when a drag starts and on every move, so a pane that collapses during a drag stays collapsed. */
	canResize: () => boolean;
	/** The width of the pane while open, in pixels. */
	getWidth: () => number;
	onResize: (width: number) => void;
	onDraggingChange: (dragging: boolean) => void;
};

/**
 * Resizes the pane by dragging its handle, from the host's connect until its disconnect.
 *
 * @remarks `side` names the inline start (`left`) or end (`right`), which swap in a right-to-left layout, so the
 * physical edge decides which way widens.
 */
export function createSidebarDrag(host: ResizableSidebar, config: SidebarResizeConfig): void {
	let before = 0;
	createPointerDragController(host, {
		getTarget: () => host,
		getHandle: config.getHandle,
		canStart: config.canResize,
		onStart: ({ event, pointerId }) => {
			event.preventDefault();
			before = config.getWidth();
			config.onDraggingChange(true);
			emitDragStart(host, { pointerId, value: before });
		},
		onMove: ({ dx }) => {
			if (config.canResize()) {
				const onRightEdge = (host.side === 'right') !== isRtl(host);
				config.onResize(before + (onRightEdge ? -dx : dx));
			}
		},
		onEnd: ({ pointerId, reason }) => {
			config.onDraggingChange(false);
			emitDragEnd(host, { pointerId, reason, before, value: config.getWidth() });
		},
	});
}

/**
 * The width a key press on the handle asks for, or `null` for a key it does not use.
 *
 * @remarks Left and Right move the separator, as in `RuiWindowSplitter`: read through `logicalArrowKey`, the key
 * toward the inline end widens a pane at the inline start (`side="left"`) and narrows one at the inline end
 * (`side="right"`), so the keys agree with a drag of the handle.
 */
export function widthForKey(event: KeyboardEvent, host: ResizableSidebar, width: number): number | null {
	const step = event.shiftKey ? KEYBOARD_STEP_LARGE : KEYBOARD_STEP;
	const towardInlineEnd = host.side === 'right' ? -step : step;
	switch (logicalArrowKey(event.key, host)) {
		case 'ArrowLeft':
			return width - towardInlineEnd;
		case 'ArrowRight':
			return width + towardInlineEnd;
		case 'Home':
			return host.minWidth;
		case 'End':
			return host.maxWidth;
		default:
			return null;
	}
}
