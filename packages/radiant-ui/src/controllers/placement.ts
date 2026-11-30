/** A placement on a physical side: the side, then `-start` or `-end` to align with the anchor's top or left edge. */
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
 * `right` when the anchor is left to right, swapped when it is right to left (`isRtl`). The `-start` and `-end`
 * alignments of every side stay physical.
 */
export type RuiPlacement =
	| RuiPhysicalPlacement
	| 'inline-start'
	| 'inline-start-start'
	| 'inline-start-end'
	| 'inline-end'
	| 'inline-end-start'
	| 'inline-end-end';
