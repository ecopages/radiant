import { describe, expect, it } from 'vitest';
import { createDeferredContentController, DeferredContentController } from './deferred-content-controller';
import { FrameLoopController } from './frame-loop-controller';
import { IntersectionController } from './intersection-controller';

describe('intersection, frame loop and deferred content controllers on the server', () => {
	it('construct, attach and destroy with no DOM, reading and calling nothing', () => {
		expect(typeof document).toBe('undefined');
		const fail = () => {
			throw new Error('nothing is read or called on the server');
		};
		const loop = new FrameLoopController({ getTargets: fail, onFrame: fail });
		const content = new DeferredContentController({ getTarget: fail, estimate: fail, onChange: fail });
		const controllers = [
			new IntersectionController({ getTargets: fail, onChange: fail }),
			loop,
			new FrameLoopController({ onFrame: fail }),
			content,
		];

		for (const controller of controllers) {
			controller.attach();
		}
		loop.keepAwake()();
		loop.wake();
		content.build();
		content.refresh();

		expect(content.built).toBe(false);
		for (const controller of controllers) {
			expect(() => controller.destroy()).not.toThrow();
		}
	});

	it('stay unbuilt on a host that connects', () => {
		const content = createDeferredContentController(
			{ registerConnectedCallback: (callback) => callback(), registerCleanupCallback: () => {} },
			{
				getTarget: () => {
					throw new Error('nothing is read on the server');
				},
				estimate: () => 1,
				onChange: () => {},
			},
		);

		expect(content.built).toBe(false);
	});
});
