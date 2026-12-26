import { mountExample } from '../../../components/primitive-example/mount-example';
import { FrameLoopController } from '@ecopages/radiant-ui/controllers';

export function mount(root: HTMLElement): () => void {
	const meter = root.querySelector<HTMLMeterElement>('[data-level]')!;
	const status = root.querySelector('[data-status]')!;
	let level = 0;

	const loop = new FrameLoopController({
		getTargets: () => [meter],
		onFrame: () => {
			level = Math.max(0, level - 0.05);
			meter.value = level;
			status.textContent = level > 0 ? 'Draining' : 'Resting';
			return level > 0;
		},
	});
	loop.attach();

	root.querySelector('button')!.addEventListener('click', () => {
		level = 1;
		loop.wake();
	});
	return () => loop.destroy();
}

mountExample('frame-loop', mount);
