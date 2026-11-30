/**
 * The direction of travel of a swipe.
 */
export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

/**
 * Which axes count for a swipe.
 */
export type SwipeAxis = 'x' | 'y' | 'both';

/**
 * What a swipe needs: the axis, the distance, and optionally a speed and how clearly it follows the axis.
 */
export type SwipeOptions = {
	/** Which travel counts. Default: `x`. */
	axis?: SwipeAxis;
	/** Minimum travel in px along the swipe axis. Default: `DEFAULT_SWIPE_THRESHOLD_PX`. */
	threshold?: number;
	/**
	 * Speed in px per ms along the swipe axis that lets a shorter travel count: a flick. The travel must still reach
	 * `MIN_FLICK_TRAVEL_PX`. Default: none, so only `threshold` decides.
	 */
	minVelocity?: number;
	/** How many times larger the travel along the axis must be than across it. Default: `1`, which is simply larger. */
	dominance?: number;
};

/**
 * The pointer's speed at release on each axis, in px per ms, signed like the travel (negative is left or up).
 */
export type SwipeVelocity = { x: number; y: number };

/**
 * `SwipeOptions` plus the speed at release, which only `minVelocity` reads.
 */
export type SwipeDecisionOptions = SwipeOptions & {
	/**
	 * The release velocity, such as two `createVelocityTracker` readings at the release `timeStamp`. Default: at rest.
	 *
	 * @remarks
	 * Measured just before the release rather than averaged from the press, so a flick after a pause still counts.
	 */
	velocity?: SwipeVelocity;
};

/**
 * The travel, in pixels, a swipe needs by default.
 */
export const DEFAULT_SWIPE_THRESHOLD_PX = 48;

/**
 * The least travel, in pixels, a fast gesture needs to count as a flick, so a twitch of the finger is not one.
 */
export const MIN_FLICK_TRAVEL_PX = 16;

/**
 * Turns pointer travel into a swipe direction, or `null` when it is not a swipe.
 *
 * @remarks
 * Pure: no DOM. A swipe needs travel along its axis that is larger than `dominance` times the travel on the other
 * axis, so a mostly-cross-axis drag is ignored, and that is either at least `threshold`, or, when `minVelocity` is
 * set, at least `MIN_FLICK_TRAVEL_PX` with a `velocity` along the axis of at least `minVelocity` in the direction of
 * the travel. With `axis: 'both'` the dominant axis decides and an exact tie is not a swipe. Without `minVelocity`,
 * `velocity` is not read.
 *
 * @example
 * ```ts
 * resolveSwipeDirection(-60, 5); // 'left'
 * resolveSwipeDirection(10, 5); // null
 * resolveSwipeDirection(-24, 2, { minVelocity: 0.5, velocity: { x: -0.6, y: 0 } }); // 'left', a flick
 * ```
 */
export function resolveSwipeDirection(
	dx: number,
	dy: number,
	{
		axis = 'x',
		threshold = DEFAULT_SWIPE_THRESHOLD_PX,
		minVelocity,
		dominance = 1,
		velocity = { x: 0, y: 0 },
	}: SwipeDecisionOptions = {},
): SwipeDirection | null {
	const travels = (along: number, across: number, speed: number): boolean => {
		const distance = Math.abs(along);
		return (
			distance > Math.abs(across) * dominance &&
			(distance >= threshold ||
				(minVelocity !== undefined &&
					distance >= MIN_FLICK_TRAVEL_PX &&
					speed * Math.sign(along) >= minVelocity))
		);
	};
	if (axis !== 'y' && travels(dx, dy, velocity.x)) {
		return dx < 0 ? 'left' : 'right';
	}
	if (axis !== 'x' && travels(dy, dx, velocity.y)) {
		return dy < 0 ? 'up' : 'down';
	}
	return null;
}
