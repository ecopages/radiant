import { describe, expect, it } from 'vitest';
import { createVelocityTracker, projectDistance, rubberBand } from './momentum';

describe('createVelocityTracker', () => {
	it('reads 0 with no samples or a single one', () => {
		const tracker = createVelocityTracker();
		expect(tracker.velocity(0)).toBe(0);
		tracker.add(0, 100);
		expect(tracker.velocity(0)).toBe(0);
	});

	it('measures the speed between the oldest sample in the horizon and the newest, with its sign', () => {
		const tracker = createVelocityTracker();
		tracker.add(0, 100);
		tracker.add(10, 110);
		tracker.add(20, 130);
		expect(tracker.velocity(20)).toBe(1.5);

		const back = createVelocityTracker();
		back.add(0, 100);
		back.add(20, 80);
		expect(back.velocity(20)).toBe(-1);
	});

	it('measures only the last horizon of a steady motion that changes speed', () => {
		const tracker = createVelocityTracker({ horizon: 50 });
		for (let time = 0; time <= 200; time += 10) {
			tracker.add(time, time <= 100 ? time * 0.1 : 10 + (time - 100) * 2);
		}
		expect(tracker.velocity(200)).toBe(2);
	});

	it('drops the samples before a pause, so a flick after a rest reads its own speed', () => {
		const tracker = createVelocityTracker();
		tracker.add(1000, 200);
		tracker.add(1410, 190);
		tracker.add(1420, 180);
		tracker.add(1430, 170);
		expect(tracker.velocity(1430)).toBe(-1);
	});

	it('reads 0 when queried after the motion went stale', () => {
		const tracker = createVelocityTracker({ staleAfter: 40 });
		tracker.add(0, 0);
		tracker.add(20, 40);
		expect(tracker.velocity(60)).toBe(2);
		expect(tracker.velocity(61)).toBe(0);
	});

	it('caps the speed either way at maxSpeed', () => {
		const tracker = createVelocityTracker({ maxSpeed: 3 });
		tracker.add(0, 0);
		tracker.add(10, 100);
		expect(tracker.velocity(10)).toBe(3);

		tracker.reset();
		tracker.add(0, 100);
		tracker.add(10, 0);
		expect(tracker.velocity(10)).toBe(-3);
	});

	it('reads 0 for samples at the same time', () => {
		const tracker = createVelocityTracker();
		tracker.add(5, 0);
		tracker.add(5, 50);
		expect(tracker.velocity(5)).toBe(0);
	});

	it('forgets every sample on reset', () => {
		const tracker = createVelocityTracker();
		tracker.add(0, 0);
		tracker.add(10, 20);
		tracker.reset();
		tracker.add(20, 0);
		expect(tracker.velocity(20)).toBe(0);
	});
});

describe('projectDistance', () => {
	it('projects the coast distance of a release velocity with the decay', () => {
		expect(projectDistance(1)).toBeCloseTo(499);
		expect(projectDistance(-0.5, 0.99)).toBeCloseTo(-49.5);
		expect(projectDistance(0)).toBe(0);
	});
});

describe('rubberBand', () => {
	it('damps overscroll, keeps its sign and stays under the dimension', () => {
		expect(rubberBand(100, 400)).toBeCloseTo(48.35, 2);
		expect(rubberBand(-100, 400)).toBeCloseTo(-48.35, 2);
		expect(rubberBand(0, 400)).toBe(0);
		expect(rubberBand(1e9, 400)).toBeLessThan(400);
	});

	it('gives 0 on a surface of size 0', () => {
		expect(rubberBand(0, 0)).toBe(0);
		expect(rubberBand(30, 0)).toBe(0);
	});

	it('resists more with a lower constant', () => {
		expect(rubberBand(100, 400, 0.2)).toBeLessThan(rubberBand(100, 400));
	});
});
