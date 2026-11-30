import { RepeatController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';

const MIN = 0;
const MAX = 100;

export function mount(root: HTMLElement): () => void {
	const value = root.querySelector('[data-value]')!;
	let count = 50;

	const stepper = (button: HTMLElement, delta: number) =>
		new RepeatController({
			getTarget: () => button,
			onStep: () => {
				const next = Math.min(MAX, Math.max(MIN, count + delta));
				if (next === count) {
					return false;
				}
				count = next;
				value.textContent = String(count);
			},
		});
	const steppers = [
		stepper(root.querySelector('[data-decrement]')!, -1),
		stepper(root.querySelector('[data-increment]')!, 1),
	];
	steppers.forEach((controller) => controller.attach());
	return () => steppers.forEach((controller) => controller.destroy());
}

mountExample('repeat', mount);
