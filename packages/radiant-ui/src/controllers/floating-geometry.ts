import type { RuiPhysicalPlacement, RuiPlacement } from './placement';

type Side = 'top' | 'right' | 'bottom' | 'left';
type Align = 'start' | 'center' | 'end';

/** Measured size of a floating surface, in pixels. */
export type FloatingSize = { width: number; height: number };
/** Fixed-position coordinates of a floating surface, in pixels. */
export type FloatingCoords = { x: number; y: number };
/** The viewport a floating surface must fit in, with the padding to keep from its edges. */
export type FloatingViewport = { width: number; height: number; padding: number };
/** Where a floating surface goes and the physical placement it ended up with after a flip. */
export type FloatingPositionResult = { coords: FloatingCoords; placement: RuiPhysicalPlacement };
/** The writing direction `inline-start` and `inline-end` sides, and `-start` and `-end` on `top` and `bottom`, resolve against. */
export type FloatingDirection = 'ltr' | 'rtl';

const OPPOSITE: Record<Side, Side> = {
	top: 'bottom',
	bottom: 'top',
	left: 'right',
	right: 'left',
};

/** The distance a floating surface keeps from the viewport edges by default, in pixels. */
export const DEFAULT_VIEWPORT_PADDING = 8;

const INLINE_SIDES: Record<FloatingDirection, Record<'inline-start' | 'inline-end', Side>> = {
	ltr: { 'inline-start': 'left', 'inline-end': 'right' },
	rtl: { 'inline-start': 'right', 'inline-end': 'left' },
};

const RTL_VERTICAL_ALIGNMENTS: Partial<Record<RuiPlacement, RuiPhysicalPlacement>> = {
	'top-start': 'top-end',
	'top-end': 'top-start',
	'bottom-start': 'bottom-end',
	'bottom-end': 'bottom-start',
};

/**
 * The physical placement `placement` means in `direction`: `inline-start` and `inline-end` become `left` or `right`,
 * and in a right-to-left layout `-start` and `-end` on `top` and `bottom` swap.
 */
export function toPhysicalPlacement(placement: RuiPlacement, direction: FloatingDirection): RuiPhysicalPlacement {
	if (placement.startsWith('inline-')) {
		const side = placement.startsWith('inline-start') ? 'inline-start' : 'inline-end';
		return `${INLINE_SIDES[direction][side]}${placement.slice(side.length)}` as RuiPhysicalPlacement;
	}
	if (direction === 'rtl') return RTL_VERTICAL_ALIGNMENTS[placement] ?? (placement as RuiPhysicalPlacement);
	return placement as RuiPhysicalPlacement;
}

function parsePlacement(placement: RuiPhysicalPlacement): { side: Side; align: Align } {
	const dash = placement.indexOf('-');
	if (dash === -1) return { side: placement as Side, align: 'center' };
	const side = placement.slice(0, dash) as Side;
	const align = placement.slice(dash + 1);
	return { side, align: align === 'start' || align === 'end' ? align : 'center' };
}

function primaryAxis(side: Side): 'x' | 'y' {
	return side === 'top' || side === 'bottom' ? 'y' : 'x';
}

function coordsFor(anchor: DOMRect, size: FloatingSize, side: Side, align: Align, gap: number): FloatingCoords {
	const { width, height } = size;
	let x = 0;
	let y = 0;

	switch (side) {
		case 'top':
			y = anchor.top - height - gap;
			break;
		case 'bottom':
			y = anchor.bottom + gap;
			break;
		case 'left':
			x = anchor.left - width - gap;
			break;
		case 'right':
			x = anchor.right + gap;
			break;
	}

	if (primaryAxis(side) === 'y') {
		if (align === 'start') x = anchor.left;
		else if (align === 'end') x = anchor.right - width;
		else x = anchor.left + (anchor.width - width) / 2;
	} else {
		if (align === 'start') y = anchor.top;
		else if (align === 'end') y = anchor.bottom - height;
		else y = anchor.top + (anchor.height - height) / 2;
	}

	return { x, y };
}

function overflowOnPrimary(coords: FloatingCoords, size: FloatingSize, side: Side, viewport: FloatingViewport): number {
	const { padding, width: vw, height: vh } = viewport;
	if (side === 'top') return Math.max(0, padding - coords.y);
	if (side === 'bottom') return Math.max(0, coords.y + size.height - (vh - padding));
	if (side === 'left') return Math.max(0, padding - coords.x);
	return Math.max(0, coords.x + size.width - (vw - padding));
}

function freeSpaceOnSide(anchor: DOMRect, size: FloatingSize, side: Side, viewport: FloatingViewport): number {
	const { padding, width: vw, height: vh } = viewport;
	if (side === 'top') return anchor.top - padding - size.height;
	if (side === 'bottom') return vh - padding - size.height - anchor.bottom;
	if (side === 'left') return anchor.left - padding - size.width;
	return vw - padding - size.width - anchor.right;
}

function toPlacement(side: Side, align: Align): RuiPhysicalPlacement {
	if (align === 'center') {
		return side;
	}
	return `${side}-${align}` as RuiPhysicalPlacement;
}

function clampCrossAxis(
	coords: FloatingCoords,
	size: FloatingSize,
	side: Side,
	viewport: FloatingViewport,
): FloatingCoords {
	const { padding, width: vw, height: vh } = viewport;
	if (primaryAxis(side) === 'y') {
		const maxX = Math.max(padding, vw - padding - size.width);
		return {
			x: Math.min(Math.max(coords.x, padding), maxX),
			y: Math.max(padding, coords.y),
		};
	}
	const maxY = Math.max(padding, vh - padding - size.height);
	return {
		x: Math.max(padding, coords.x),
		y: Math.min(Math.max(coords.y, padding), maxY),
	};
}

/**
 * Computes fixed-position coords for a floating surface.
 *
 * @remarks
 * Pure: the caller passes the viewport, and the anchor's writing direction for an `inline-start` or `inline-end`
 * placement or a `-start` or `-end` alignment on `top` or `bottom`, so this runs without a DOM. Prefers `placement`,
 * then flips on the primary axis when the opposite side has more free space. Clamps only the cross-axis so the
 * floating surface never slides onto its anchor.
 */
export function computeFloatingCoords(
	anchor: DOMRect,
	size: FloatingSize,
	placement: RuiPlacement,
	gap: number,
	viewport: FloatingViewport,
	direction: FloatingDirection = 'ltr',
): FloatingCoords {
	return computeFloatingPosition(anchor, size, placement, gap, viewport, direction).coords;
}

/**
 * Computes fixed-position coords and the resolved placement (after flip).
 *
 * @remarks The resolved placement is physical: an `inline-end` placement resolves to `right` or `left`, and a
 * right-to-left `bottom-start` resolves to `bottom-end`.
 */
export function computeFloatingPosition(
	anchor: DOMRect,
	size: FloatingSize,
	placement: RuiPlacement,
	gap: number,
	viewport: FloatingViewport,
	direction: FloatingDirection = 'ltr',
): FloatingPositionResult {
	const { side: preferred, align } = parsePlacement(toPhysicalPlacement(placement, direction));
	const preferredCoords = coordsFor(anchor, size, preferred, align, gap);
	const preferredOverflow = overflowOnPrimary(preferredCoords, size, preferred, viewport);

	let side = preferred;
	let coords = preferredCoords;

	if (preferredOverflow > 0) {
		const flipped = OPPOSITE[preferred];
		const flippedCoords = coordsFor(anchor, size, flipped, align, gap);
		const preferredFree = freeSpaceOnSide(anchor, size, preferred, viewport);
		const flippedFree = freeSpaceOnSide(anchor, size, flipped, viewport);
		if (flippedFree > preferredFree) {
			side = flipped;
			coords = flippedCoords;
		}
	}

	return {
		coords: clampCrossAxis(coords, size, side, viewport),
		placement: toPlacement(side, align),
	};
}
