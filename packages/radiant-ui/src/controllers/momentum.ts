/** How a `VelocityTracker` picks the samples a velocity is measured over. */
export type VelocityTrackerOptions = {
	/** Milliseconds before the newest sample that still count. Default: `100`. */
	horizon?: number;
	/**
	 * Milliseconds without a sample after which the motion counts as stopped. Default: `40`.
	 *
	 * @remarks
	 * A gap this long between two samples drops the samples before it, and a query this long after the newest
	 * sample reads `0`, so a pointer that rested before release has no speed.
	 */
	staleAfter?: number;
	/** The largest speed reported, in units per ms, either way. Default: `8`. */
	maxSpeed?: number;
};

/** Collects timed positions on one axis and reports how fast they were changing. */
export type VelocityTracker = {
	/** Records `value` at `time`, both in the caller's units; times must not decrease. */
	add(time: number, value: number): void;
	/** Units per ms at `time` over the recent samples, signed; `0` with fewer than two or when stale. */
	velocity(time: number): number;
	/** Drops every sample, for the start of a new gesture. */
	reset(): void;
};

type Sample = { time: number; value: number };

/**
 * Creates a tracker for the speed of one coordinate, such as a pointer's `clientX`, over the last moments of a motion.
 *
 * @remarks
 * Pure: no DOM. The velocity is the change from the oldest sample inside `horizon` of the newest to the newest,
 * divided by the time between them, so it reflects how the pointer moved just before the query rather than since
 * the press. Feed it `event.timeStamp` and a coordinate on press, on every move and on release, then ask it at the
 * release `timeStamp`. Use one tracker per axis.
 *
 * @example
 * ```ts
 * const x = createVelocityTracker();
 * x.add(0, 200); // the press, then a 400 ms rest
 * x.add(410, 190);
 * x.add(430, 170);
 * x.velocity(430); // -1, the flick at the end
 * ```
 */
export function createVelocityTracker({
	horizon = 100,
	staleAfter = 40,
	maxSpeed = 8,
}: VelocityTrackerOptions = {}): VelocityTracker {
	let samples: Sample[] = [];
	return {
		add(time, value) {
			const newest = samples.at(-1);
			if (newest && time - newest.time > staleAfter) {
				samples = [];
			}
			samples.push({ time, value });
			samples = samples.filter((sample) => time - sample.time <= horizon);
		},
		velocity(time) {
			const oldest = samples[0];
			const newest = samples.at(-1);
			if (!oldest || !newest || time - newest.time > staleAfter || newest.time === oldest.time) {
				return 0;
			}
			const speed = (newest.value - oldest.value) / (newest.time - oldest.time);
			return Math.max(-maxSpeed, Math.min(maxSpeed, speed));
		},
		reset() {
			samples = [];
		},
	};
}

/**
 * How far a motion released at `velocity` coasts before it stops, in the units of `velocity` times ms.
 *
 * @remarks
 * Pure. Each millisecond keeps `decay` of the previous one's speed, so the distance is
 * `velocity * decay / (1 - decay)`. The default `0.998` is the deceleration of a normal momentum scroll; `0.99`
 * stops sooner. Use it to pick the snap point a flick is heading to.
 *
 * @example
 * ```ts
 * projectDistance(1); // 499, px for 1 px per ms
 * projectDistance(-0.5, 0.99); // -49.5
 * ```
 */
export function projectDistance(velocity: number, decay = 0.998): number {
	return (velocity * decay) / (1 - decay);
}

/**
 * Damps `distance` dragged past an edge, so the overscroll grows ever slower and never reaches `dimension`.
 *
 * @remarks
 * Pure. The rubber band of a native scroll view: `(1 - 1 / (|distance| * constant / dimension + 1)) * dimension`,
 * with the sign of `distance`. `dimension` is the size of the scrolling surface along the drag and `constant`
 * (default `0.55`) its stiffness: lower resists more. A surface of size `0` has no room to stretch and gives `0`.
 *
 * @example
 * ```ts
 * rubberBand(100, 400); // about 48.4
 * rubberBand(-100, 400); // about -48.4
 * ```
 */
export function rubberBand(distance: number, dimension: number, constant = 0.55): number {
	if (dimension === 0) {
		return 0;
	}
	const stretched = (1 - 1 / ((Math.abs(distance) * constant) / dimension + 1)) * dimension;
	return Math.sign(distance) * stretched;
}
