/**
 * A placement on a physical side: the side, then `-start` or `-end` to align with the anchor's top or left edge.
 *
 * @remarks This is what a placement resolves to, as `data-placement` names it.
 */
export type RuiPhysicalPlacement =
	| 'top'
	| 'top-start'
	| 'top-end'
	| 'right'
	| 'right-start'
	| 'right-end'
	| 'bottom'
	| 'bottom-start'
	| 'bottom-end'
	| 'left'
	| 'left-start'
	| 'left-end';

/**
 * Placement of a floating surface relative to its anchor.
 *
 * @remarks `inline-start` and `inline-end` name the side where a line of the anchor's text starts and ends: `left` and
 * `right` when the anchor is left to right, swapped when it is right to left (`isRtl`). On `top` and `bottom`,
 * `-start` and `-end` align with the anchor's inline start and end too, so a right-to-left `bottom-start` lines up
 * with the anchor's right edge and resolves to `bottom-end`. On a side (`left`, `right`, `inline-start`,
 * `inline-end`), `-start` and `-end` align with the anchor's top and bottom.
 */
export type RuiPlacement =
	| RuiPhysicalPlacement
	| 'inline-start'
	| 'inline-start-start'
	| 'inline-start-end'
	| 'inline-end'
	| 'inline-end-start'
	| 'inline-end-end';
